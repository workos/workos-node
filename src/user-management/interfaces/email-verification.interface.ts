// @oagen-ignore-file
export interface EmailVerification {
  /** Distinguishes the email verification object. */
  object: 'email_verification';
  /** The unique ID of the email verification code. */
  id: string;
  /** The unique ID of the user. */
  userId: string;
  /** The email address of the user. */
  email: string;
  /** The timestamp when the email verification code expires. */
  expiresAt: Date;
  /** The code used to verify the email. */
  code: string;
  /** An ISO 8601 timestamp. */
  createdAt: Date;
  /** An ISO 8601 timestamp. */
  updatedAt: Date;
}

export interface EmailVerificationEvent {
  object: 'email_verification';
  id: string;
  userId: string;
  email: string;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface EmailVerificationResponse {
  object: 'email_verification';
  id: string;
  user_id: string;
  email: string;
  expires_at: string;
  code: string;
  created_at: string;
  updated_at: string;
}

export interface EmailVerificationEventResponse {
  object: 'email_verification';
  id: string;
  user_id: string;
  email: string;
  expires_at: string;
  created_at: string;
  updated_at: string;
}
