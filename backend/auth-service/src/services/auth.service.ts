import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { CreateUserDto, LoginDto, AuthTokens, User } from '@stellar-milestones/shared';
import { db } from '../db';

export class AuthService {
  private readonly JWT_SECRET = process.env.JWT_SECRET ?? 'dev_secret';
  private readonly JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? '7d';
  private readonly SALT_ROUNDS = 12;

  async register(dto: CreateUserDto): Promise<{ user: Omit<User, 'passwordHash'>; tokens: AuthTokens }> {
    const existing = await db.query(
      'SELECT id FROM users WHERE email = $1 OR username = $2',
      [dto.email, dto.username],
    );

    if (existing.rows.length > 0) {
      throw new Error('User with this email or username already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, this.SALT_ROUNDS);

    const result = await db.query<User & { password_hash: string }>(
      `INSERT INTO users (email, username, display_name, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, username, display_name, role, status, reputation_score,
                 completed_milestones, created_at, updated_at`,
      [dto.email, dto.username, dto.displayName, passwordHash, dto.role],
    );

    const user = this.mapRow(result.rows[0]);
    const tokens = this.generateTokens(user);
    await this.storeRefreshToken(user.id, tokens.refreshToken);

    return { user, tokens };
  }

  async login(dto: LoginDto): Promise<{ user: Omit<User, 'passwordHash'>; tokens: AuthTokens }> {
    const result = await db.query<Record<string, unknown>>(
      `SELECT id, email, username, display_name, role, status, reputation_score,
              completed_milestones, password_hash, created_at, updated_at
       FROM users WHERE email = $1`,
      [dto.email],
    );

    if (result.rows.length === 0) {
      throw new Error('Invalid credentials');
    }

    const row = result.rows[0];
    const valid = await bcrypt.compare(dto.password, row.password_hash as string);
    if (!valid) {
      throw new Error('Invalid credentials');
    }

    if (row.status === 'suspended') {
      throw new Error('Account suspended');
    }

    const user = this.mapRow(row);
    const tokens = this.generateTokens(user);
    await this.storeRefreshToken(user.id, tokens.refreshToken);

    return { user, tokens };
  }

  async refreshToken(refreshToken: string): Promise<AuthTokens> {
    const payload = jwt.verify(refreshToken, this.JWT_SECRET) as { sub: string };
    const stored = await db.query(
      'SELECT user_id FROM refresh_tokens WHERE token = $1 AND expires_at > NOW()',
      [refreshToken],
    );

    if (stored.rows.length === 0) {
      throw new Error('Refresh token not found or expired');
    }

    const userResult = await db.query<Record<string, unknown>>(
      'SELECT id, email, role FROM users WHERE id = $1',
      [payload.sub],
    );

    if (userResult.rows.length === 0) {
      throw new Error('User not found');
    }

    const user = userResult.rows[0];
    await db.query('DELETE FROM refresh_tokens WHERE token = $1', [refreshToken]);

    const tokens = this.generateTokens({
      id: user.id as string,
      email: user.email as string,
      role: user.role as string,
    } as User);

    await this.storeRefreshToken(user.id as string, tokens.refreshToken);
    return tokens;
  }

  async logout(refreshToken: string): Promise<void> {
    await db.query('DELETE FROM refresh_tokens WHERE token = $1', [refreshToken]);
  }

  async getMe(token: string): Promise<Omit<User, 'passwordHash'>> {
    const payload = jwt.verify(token, this.JWT_SECRET) as { sub: string };
    const result = await db.query<Record<string, unknown>>(
      `SELECT id, email, username, display_name, role, status, stellar_public_key,
              avatar_url, bio, reputation_score, completed_milestones, created_at, updated_at
       FROM users WHERE id = $1`,
      [payload.sub],
    );

    if (result.rows.length === 0) {
      throw new Error('User not found');
    }

    return this.mapRow(result.rows[0]);
  }

  private generateTokens(user: Pick<User, 'id' | 'email' | 'role'>): AuthTokens {
    const accessToken = jwt.sign(
      { sub: user.id, email: user.email, role: user.role },
      this.JWT_SECRET,
      { expiresIn: this.JWT_EXPIRES_IN } as jwt.SignOptions,
    );

    const refreshToken = jwt.sign(
      { sub: user.id },
      this.JWT_SECRET,
      { expiresIn: '30d' } as jwt.SignOptions,
    );

    return { accessToken, refreshToken, expiresIn: 7 * 24 * 60 * 60 };
  }

  private async storeRefreshToken(userId: string, token: string): Promise<void> {
    await db.query(
      `INSERT INTO refresh_tokens (user_id, token, expires_at)
       VALUES ($1, $2, NOW() + INTERVAL '30 days')`,
      [userId, token],
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private mapRow(row: any): User {
    return {
      id: row.id,
      email: row.email,
      username: row.username,
      displayName: row.display_name,
      role: row.role,
      status: row.status ?? 'active',
      stellarPublicKey: row.stellar_public_key ?? undefined,
      avatarUrl: row.avatar_url ?? undefined,
      bio: row.bio ?? undefined,
      reputationScore: Number(row.reputation_score ?? 0),
      completedMilestones: Number(row.completed_milestones ?? 0),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
