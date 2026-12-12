export class UserSignInModel {
  userid: number;
  name: string;
  email: string;
  platformdetail: SocialPlatform;
}

export class SocialPlatform {
  platform: string = 'google';

  /**
   * The credential issued by the provider: a Google id_token, or a
   * GitHub/Facebook access token. The API verifies this with the provider
   * before issuing a session. Without it the API returns 401 -- it used to
   * trust `email` and `platformid` from this payload, which meant anyone
   * could obtain a session for any account.
   */
  token: string;

  /** Ignored by the API; the provider id comes from the verified token. */
  platformid: string;

  /** Ignored by the API; the avatar comes from the verified profile. */
  platformImage: string;
}

export class UserLoginResponse {
  userGuid: string;
  userName: string;
  userEmail: string;
  profileUrl: string;
  response: string;
}
