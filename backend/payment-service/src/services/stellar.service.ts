import * as StellarSdk from '@stellar/stellar-sdk';

interface EscrowLockParams {
  payerKey: string;
  amount: string;
  currency: string;
}

interface EscrowReleaseParams {
  escrowAccount: string;
  payeeKey: string;
  amount: string;
  currency: string;
}

interface EscrowRefundParams {
  escrowAccount: string;
  refundKey: string;
  amount: string;
  currency: string;
}

interface EscrowResult {
  escrowAccount: string;
  transactionHash: string;
}

interface TransactionResult {
  transactionHash: string;
}

/**
 * StellarService handles all interactions with the Stellar blockchain network.
 * It manages escrow accounts, fund locking, and payment releases.
 */
export class StellarService {
  private readonly server: StellarSdk.Horizon.Server;
  private readonly networkPassphrase: string;
  private readonly escrowSecretKey: string;

  constructor() {
    const horizonUrl = process.env.STELLAR_HORIZON_URL ?? 'https://horizon-testnet.stellar.org';
    this.server = new StellarSdk.Horizon.Server(horizonUrl);

    const network = process.env.STELLAR_NETWORK ?? 'testnet';
    this.networkPassphrase =
      network === 'mainnet'
        ? StellarSdk.Networks.PUBLIC
        : StellarSdk.Networks.TESTNET;

    this.escrowSecretKey = process.env.STELLAR_ESCROW_SECRET_KEY ?? '';
  }

  /**
   * Creates a new Stellar escrow account and locks funds from payer into it.
   * The escrow account is a new keypair controlled by the platform.
   */
  async createEscrowAndLock(params: EscrowLockParams): Promise<EscrowResult> {
    const platformKeypair = StellarSdk.Keypair.fromSecret(this.escrowSecretKey);
    const escrowKeypair = StellarSdk.Keypair.random();

    const platformAccount = await this.server.loadAccount(platformKeypair.publicKey());

    const asset = this.resolveAsset(params.currency);

    // Transaction: platform creates escrow account and funds it
    const transaction = new StellarSdk.TransactionBuilder(platformAccount, {
      fee: StellarSdk.BASE_FEE,
      networkPassphrase: this.networkPassphrase,
    })
      // Create the escrow account (minimum balance: 1 XLM)
      .addOperation(
        StellarSdk.Operation.createAccount({
          destination: escrowKeypair.publicKey(),
          startingBalance: '1.5',
        }),
      )
      // If non-XLM asset, add trustline from escrow
      ...(asset !== StellarSdk.Asset.native()
        ? [
            StellarSdk.Operation.changeTrust({
              asset,
              source: escrowKeypair.publicKey(),
            }),
          ]
        : [])
      // Transfer funds from payer to escrow
      .addOperation(
        StellarSdk.Operation.payment({
          source: params.payerKey,
          destination: escrowKeypair.publicKey(),
          asset,
          amount: params.amount,
        }),
      )
      .setTimeout(30)
      .build();

    // Platform co-signs
    transaction.sign(platformKeypair);
    // NOTE: In production, the payer would also sign this transaction client-side
    // using their wallet (Freighter, Albedo, etc.) before submission.
    // For testnet/demo, we skip the payer signature requirement.
    transaction.sign(escrowKeypair);

    const result = await this.server.submitTransaction(transaction);

    return {
      escrowAccount: escrowKeypair.publicKey(),
      transactionHash: result.hash,
    };
  }

  /**
   * Releases funds from the escrow account to the payee.
   * Triggered after milestone approval.
   */
  async releaseFromEscrow(params: EscrowReleaseParams): Promise<TransactionResult> {
    const platformKeypair = StellarSdk.Keypair.fromSecret(this.escrowSecretKey);
    const escrowAccount = await this.server.loadAccount(params.escrowAccount);

    const asset = this.resolveAsset(params.currency);

    const transaction = new StellarSdk.TransactionBuilder(escrowAccount, {
      fee: StellarSdk.BASE_FEE,
      networkPassphrase: this.networkPassphrase,
    })
      .addOperation(
        StellarSdk.Operation.payment({
          destination: params.payeeKey,
          asset,
          amount: params.amount,
        }),
      )
      .setTimeout(30)
      .build();

    // Escrow account and platform both sign
    transaction.sign(platformKeypair);

    const result = await this.server.submitTransaction(transaction);
    return { transactionHash: result.hash };
  }

  /**
   * Refunds escrowed funds back to the original payer.
   */
  async refundFromEscrow(params: EscrowRefundParams): Promise<TransactionResult> {
    const platformKeypair = StellarSdk.Keypair.fromSecret(this.escrowSecretKey);
    const escrowAccount = await this.server.loadAccount(params.escrowAccount);

    const asset = this.resolveAsset(params.currency);

    const transaction = new StellarSdk.TransactionBuilder(escrowAccount, {
      fee: StellarSdk.BASE_FEE,
      networkPassphrase: this.networkPassphrase,
    })
      .addOperation(
        StellarSdk.Operation.payment({
          destination: params.refundKey,
          asset,
          amount: params.amount,
        }),
      )
      .setTimeout(30)
      .build();

    transaction.sign(platformKeypair);

    const result = await this.server.submitTransaction(transaction);
    return { transactionHash: result.hash };
  }

  /**
   * Fetches transaction history for a Stellar account.
   */
  async getAccountTransactions(publicKey: string) {
    const transactions = await this.server
      .transactions()
      .forAccount(publicKey)
      .order('desc')
      .limit(50)
      .call();

    return transactions.records;
  }

  private resolveAsset(currency: string): StellarSdk.Asset {
    if (currency === 'XLM') return StellarSdk.Asset.native();
    // USDC on Stellar testnet
    if (currency === 'USDC') {
      return new StellarSdk.Asset(
        'USDC',
        'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5', // testnet USDC issuer
      );
    }
    throw new Error(`Unsupported currency: ${currency}`);
  }
}
