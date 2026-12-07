import express from 'express';
import { login } from '../controllers/login.js';
import { verificarToken } from '../middlewares/auth.js';

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  standardHeaders: true,
    legacyHeaders: false,
  message: {
   error: 'Demasiados intentos. Vuelve a intentarlo en 15 minutos',
},
});

router.post('/api/login', login, loginLimiter); 

router.get("/api/me", verificarToken, (req, res) => {
    return res.status(200).json({
        user: req.usuario,
        role: req.usuario.role,
    });
});

export default router;
