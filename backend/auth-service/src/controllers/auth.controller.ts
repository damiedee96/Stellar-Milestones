import { Request, Response } from 'express';
import { AuthService } from '../services/auth.service';
import { CreateUserDto, LoginDto } from '@stellar-milestones/shared';

const authService = new AuthService();

export class AuthController {
  async register(req: Request, res: Response): Promise<void> {
    try {
      const dto: CreateUserDto = req.body;
      const result = await authService.register(dto);
      res.status(201).json({ success: true, data: result });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Registration failed';
      const status = message.includes('already exists') ? 409 : 400;
      res.status(status).json({ success: false, error: message });
    }
  }

  async login(req: Request, res: Response): Promise<void> {
    try {
      const dto: LoginDto = req.body;
      const result = await authService.login(dto);
      res.json({ success: true, data: result });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Login failed';
      res.status(401).json({ success: false, error: message });
    }
  }

  async refreshToken(req: Request, res: Response): Promise<void> {
    try {
      const { refreshToken } = req.body as { refreshToken: string };
      if (!refreshToken) {
        res.status(400).json({ success: false, error: 'Refresh token required' });
        return;
      }
      const result = await authService.refreshToken(refreshToken);
      res.json({ success: true, data: result });
    } catch (err: unknown) {
      res.status(401).json({ success: false, error: 'Invalid refresh token' });
    }
  }

  async logout(req: Request, res: Response): Promise<void> {
    try {
      const { refreshToken } = req.body as { refreshToken: string };
      if (refreshToken) {
        await authService.logout(refreshToken);
      }
      res.json({ success: true, message: 'Logged out successfully' });
    } catch {
      res.status(500).json({ success: false, error: 'Logout failed' });
    }
  }

  async me(req: Request, res: Response): Promise<void> {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader?.startsWith('Bearer ')) {
        res.status(401).json({ success: false, error: 'Unauthorized' });
        return;
      }
      const token = authHeader.split(' ')[1];
      const user = await authService.getMe(token);
      res.json({ success: true, data: user });
    } catch {
      res.status(401).json({ success: false, error: 'Invalid token' });
    }
  }
}
