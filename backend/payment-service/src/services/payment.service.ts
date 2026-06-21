import { v4 as uuidv4 } from 'uuid';
import { Payment, PaymentStatus, PaymentType, EscrowFundsDto, ReleaseFundsDto } from '@stellar-milestones/shared';
import { db } from '../db';
import { StellarService } from './stellar.service';

const stellarService = new StellarService();

export class PaymentService {
  async getByMilestone(milestoneId: string): Promise<Payment[]> {
    const result = await db.query<Record<string, unknown>>(
      'SELECT * FROM payments WHERE milestone_id = $1 ORDER BY created_at DESC',
      [milestoneId],
    );
    return result.rows.map(this.mapRow);
  }

  async getUserHistory(userId: string): Promise<Payment[]> {
    const result = await db.query<Record<string, unknown>>(
      'SELECT * FROM payments WHERE payer_id = $1 OR payee_id = $1 ORDER BY created_at DESC',
      [userId],
    );
    return result.rows.map(this.mapRow);
  }

  async lockEscrow(userId: string, dto: EscrowFundsDto): Promise<Payment> {
    // Verify milestone exists and user is the project client
    const milestoneResult = await db.query<{ project_id: string }>(
      'SELECT project_id FROM milestones WHERE id = $1',
      [dto.milestoneId],
    );
    if (!milestoneResult.rows[0]) throw new Error('Milestone not found');

    const projectResult = await db.query<{ client_id: string; freelancer_id: string }>(
      'SELECT client_id, freelancer_id FROM projects WHERE id = $1',
      [milestoneResult.rows[0].project_id],
    );
    if (!projectResult.rows[0]) throw new Error('Project not found');
    if (projectResult.rows[0].client_id !== userId) throw new Error('Unauthorized: only client can fund escrow');

    // Create Stellar escrow account and lock funds
    const { escrowAccount, transactionHash } = await stellarService.createEscrowAndLock({
      payerKey: dto.payerStellarKey,
      amount: dto.amount.toString(),
      currency: dto.currency,
    });

    const id = uuidv4();
    const result = await db.query<Record<string, unknown>>(
      `INSERT INTO payments
         (id, project_id, milestone_id, payer_id, payee_id, amount, currency,
          status, type, stellar_transaction_hash, stellar_escrow_account)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [
        id,
        milestoneResult.rows[0].project_id,
        dto.milestoneId,
        userId,
        projectResult.rows[0].freelancer_id,
        dto.amount,
        dto.currency,
        PaymentStatus.ESCROWED,
        PaymentType.ESCROW_LOCK,
        transactionHash,
        escrowAccount,
      ],
    );

    // Update milestone with escrow tx hash
    await db.query(
      'UPDATE milestones SET escrow_transaction_hash = $1 WHERE id = $2',
      [transactionHash, dto.milestoneId],
    );

    return this.mapRow(result.rows[0]!);
  }

  async releaseFunds(userId: string, dto: ReleaseFundsDto): Promise<Payment> {
    const milestoneResult = await db.query<{ project_id: string; status: string }>(
      'SELECT project_id, status FROM milestones WHERE id = $1',
      [dto.milestoneId],
    );

    if (!milestoneResult.rows[0]) throw new Error('Milestone not found');
    if (milestoneResult.rows[0].status !== 'approved') {
      throw new Error('Milestone must be approved before funds can be released');
    }

    const projectResult = await db.query<{ client_id: string }>(
      'SELECT client_id FROM projects WHERE id = $1',
      [milestoneResult.rows[0].project_id],
    );
    if (projectResult.rows[0]?.client_id !== userId) throw new Error('Unauthorized');

    // Get the escrowed payment
    const escrowPayment = await db.query<Record<string, unknown>>(
      `SELECT * FROM payments
       WHERE milestone_id = $1 AND type = $2 AND status = $3
       ORDER BY created_at DESC LIMIT 1`,
      [dto.milestoneId, PaymentType.ESCROW_LOCK, PaymentStatus.ESCROWED],
    );

    if (!escrowPayment.rows[0]) throw new Error('No escrowed payment found for this milestone');

    const escrowAccount = escrowPayment.rows[0]['stellar_escrow_account'] as string;
    const amount = escrowPayment.rows[0]['amount'] as string;
    const currency = escrowPayment.rows[0]['currency'] as string;

    // Release from Stellar escrow
    const { transactionHash } = await stellarService.releaseFromEscrow({
      escrowAccount,
      payeeKey: dto.payeeStellarKey,
      amount: amount.toString(),
      currency,
    });

    // Update escrow payment status
    await db.query(
      'UPDATE payments SET status = $1, updated_at = NOW() WHERE id = $2',
      [PaymentStatus.RELEASED, escrowPayment.rows[0]['id']],
    );

    // Create release payment record
    const id = uuidv4();
    const result = await db.query<Record<string, unknown>>(
      `INSERT INTO payments
         (id, project_id, milestone_id, payer_id, payee_id, amount, currency,
          status, type, stellar_transaction_hash)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        id,
        escrowPayment.rows[0]['project_id'],
        dto.milestoneId,
        escrowPayment.rows[0]['payer_id'],
        escrowPayment.rows[0]['payee_id'],
        amount,
        currency,
        PaymentStatus.RELEASED,
        PaymentType.MILESTONE_RELEASE,
        transactionHash,
      ],
    );

    // Update milestone status to paid
    await db.query(
      'UPDATE milestones SET status = $1, payment_transaction_hash = $2 WHERE id = $3',
      ['paid', transactionHash, dto.milestoneId],
    );

    return this.mapRow(result.rows[0]!);
  }

  async refund(paymentId: string, userId: string): Promise<Payment> {
    const paymentResult = await db.query<Record<string, unknown>>(
      'SELECT * FROM payments WHERE id = $1',
      [paymentId],
    );

    if (!paymentResult.rows[0]) throw new Error('Payment not found');
    if (paymentResult.rows[0]['payer_id'] !== userId) throw new Error('Unauthorized');
    if (paymentResult.rows[0]['status'] !== PaymentStatus.ESCROWED) {
      throw new Error('Only escrowed payments can be refunded');
    }

    const escrowAccount = paymentResult.rows[0]['stellar_escrow_account'] as string;
    const payerKey = paymentResult.rows[0]['payer_stellar_key'] as string ?? '';

    await stellarService.refundFromEscrow({
      escrowAccount,
      refundKey: payerKey,
      amount: String(paymentResult.rows[0]['amount']),
      currency: paymentResult.rows[0]['currency'] as string,
    });

    await db.query(
      'UPDATE payments SET status = $1, updated_at = NOW() WHERE id = $2',
      [PaymentStatus.REFUNDED, paymentId],
    );

    return this.mapRow({ ...paymentResult.rows[0]!, status: PaymentStatus.REFUNDED });
  }

  private mapRow(row: Record<string, unknown>): Payment {
    return {
      id: row['id'] as string,
      projectId: row['project_id'] as string,
      milestoneId: row['milestone_id'] as string,
      payerId: row['payer_id'] as string,
      payeeId: row['payee_id'] as string,
      amount: Number(row['amount']),
      currency: row['currency'] as string,
      status: row['status'] as PaymentStatus,
      type: row['type'] as PaymentType,
      stellarTransactionHash: row['stellar_transaction_hash'] as string | undefined,
      stellarEscrowAccount: row['stellar_escrow_account'] as string | undefined,
      metadata: row['metadata'] as Record<string, unknown> | undefined,
      createdAt: row['created_at'] as string,
      updatedAt: row['updated_at'] as string,
    };
  }
}
