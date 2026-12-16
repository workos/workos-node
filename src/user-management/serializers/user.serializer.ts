// @oagen-ignore-file
import { User, UserResponse } from '../interfaces';

export const deserializeUser = (user: UserResponse): User => ({
  object: user.object,
  id: user.id,
  email: user.email,
  emailVerified: user.email_verified,
  name: user.name ?? null,
  firstName: user.first_name,
  profilePictureUrl: user.profile_picture_url,
  lastName: user.last_name,
  lastSignInAt:
    user.last_sign_in_at != null ? new Date(user.last_sign_in_at) : null,
  locale: user.locale,
  createdAt: new Date(user.created_at),
  updatedAt: new Date(user.updated_at),
  externalId: user.external_id ?? null,
  metadata: user.metadata ?? {},
});
