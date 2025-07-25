import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
import { Strategy as JwtStrategy, ExtractJwt } from 'passport-jwt';
import bcrypt from 'bcryptjs';
import { query } from '../database/connection';
import { Express } from 'express';

// JWT Strategy
const jwtOptions = {
  jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
  secretOrKey: process.env.JWT_SECRET!,
};

passport.use(new JwtStrategy(jwtOptions, async (payload, done) => {
  try {
    const result = await query(
      `SELECT id, email, display_name, style_aesthetic, is_premium, is_active, email_verified
       FROM users 
       WHERE id = $1 AND is_active = true`,
      [payload.id]
    );

    if (result.rows.length === 0) {
      return done(null, false);
    }

    const user = result.rows[0];
    return done(null, user);
  } catch (error) {
    return done(error, false);
  }
}));

// Local Strategy for email/password authentication
passport.use(new LocalStrategy({
  usernameField: 'email',
  passwordField: 'password'
}, async (email, password, done) => {
  try {
    const result = await query(
      `SELECT id, email, password_hash, display_name, is_active
       FROM users 
       WHERE email = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      return done(null, false, { message: 'Invalid email or password' });
    }

    const user = result.rows[0];

    if (!user.is_active) {
      return done(null, false, { message: 'Account is deactivated' });
    }

    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return done(null, false, { message: 'Invalid email or password' });
    }

    // Remove password hash from user object
    const { password_hash, ...userWithoutPassword } = user;
    return done(null, userWithoutPassword);
  } catch (error) {
    return done(error);
  }
}));

// Serialize user for session (not used in JWT approach, but required by Passport)
passport.serializeUser((user: any, done) => {
  done(null, user.id);
});

// Deserialize user from session (not used in JWT approach, but required by Passport)
passport.deserializeUser(async (id: string, done) => {
  try {
    const result = await query(
      `SELECT id, email, display_name, style_aesthetic, is_premium, is_active
       FROM users 
       WHERE id = $1 AND is_active = true`,
      [id]
    );

    if (result.rows.length === 0) {
      return done(null, false);
    }

    done(null, result.rows[0]);
  } catch (error) {
    done(error);
  }
});

// Initialize Passport
export const initializePassport = (app: Express): void => {
  app.use(passport.initialize());
  
  // Note: We're not using sessions for JWT-based auth
  // app.use(passport.session());
  
  console.log('✅ Passport.js initialized');
};

export default passport; 