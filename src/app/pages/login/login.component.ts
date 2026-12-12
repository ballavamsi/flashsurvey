import { StorageService } from './../../services/storage/storage.service';
import { Router } from '@angular/router';
import { Component, OnInit, OnDestroy } from '@angular/core';
import { MatLegacySnackBar as MatSnackBar } from '@angular/material/legacy-snack-bar';
import {
  UntypedFormGroup,
  UntypedFormControl,
  Validators,
} from '@angular/forms';
import {
  SocialAuthService,
  GoogleLoginProvider,
  FacebookLoginProvider,
} from '@abacritt/angularx-social-login';
import { UserService } from 'src/app/services/user/user.service';
import { UserSignInModel, SocialPlatform } from 'src/app/models/users';
import { OverlayService } from 'src/app/components/overlay/overlay.service';
import { Constants } from 'src/app/variables/constants';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent implements OnInit, OnDestroy {
  //
  public errorMessage = '';
  public platform = '';
  public fg: UntypedFormGroup;

  constructor(
    private snackBar: MatSnackBar,
    private router: Router,
    private storageService: StorageService,
    private _socialAuthService: SocialAuthService,
    private _userService: UserService,
    private _overlayService: OverlayService
  ) {
    this.fg = new UntypedFormGroup({
      email: new UntypedFormControl('', [
        Validators.required,
        Validators.maxLength(255),
      ]),
      password: new UntypedFormControl('', [
        Validators.required,
        Validators.minLength(8),
      ]),
    });

    this._overlayService.show();
    this._socialAuthService.initState.subscribe(
      () => {},
      console.error,
      () => {
        console.log('all providers are ready');
        this._overlayService.hide();
      }
    );

    this._socialAuthService.authState.subscribe((user) => {
      this._overlayService.show();
      let loginUser = new UserSignInModel();
      let platformDetails = new SocialPlatform();
      loginUser.name = user.firstName;
      loginUser.email = user.email;

      // Was hardcoded to 'google', so a Facebook sign-in was reported to the
      // API as a Google one. user.provider is what was actually used.
      platformDetails.platform = (user.provider || this.platform || 'google')
        .toString()
        .toLowerCase();

      // The credential the API verifies with the provider. Google issues an
      // id_token; Facebook returns an access token. Without this the API has
      // nothing to check and answers 401.
      platformDetails.token = user.idToken || user.authToken;

      platformDetails.platformid = user.id;
      platformDetails.platformImage = user.photoUrl;

      loginUser.platformdetail = platformDetails;

      if (!platformDetails.token) {
        this._overlayService.hide();
        this.errorMessage =
          'Sign-in did not return a token from ' +
          platformDetails.platform +
          '. Please try again.';
        return;
      }

      this._userService.signInUser(loginUser).subscribe(
        (data) => {
          this.storageService.setSession(
            Constants.SessionKey,
            JSON.stringify(data)
          );
          this.storageService.setSession(Constants.AuthToken, user.authToken);
          this._overlayService.hide();
          this.router.navigate(['/dashboard']);
        },
        (error) => {
          this._overlayService.hide();
          switch (error.error) {
            case 'InactiveUser':
              this.errorMessage = 'You are no longer active.';
              break;
            case 'InvalidUser':
              this.errorMessage = 'Invalid user detected.';
              break;
            case 'Unauthorized User':
              // The API could not verify the credential with the provider.
              this.errorMessage =
                'We could not verify that sign-in. Please try again.';
              break;
            default:
              this.errorMessage =
                'Our API seems to be down, we are out of free hits for this period, give us sometime to get back.';
              break;
          }
        }
      );
    });
  }

  ngOnInit() {
    var body = document.getElementsByTagName('body')[0];
    body.classList.add('bg-default');
  }
  ngOnDestroy(): void {
    var body = document.getElementsByTagName('body')[0];
    body.classList.remove('bg-default');
  }

  changedData() {
    this.errorMessage = '';
  }

  fsGoogleAutoLogin(e: any) {
    console.log('fsGoogleAutoLogin', e);
    // this._overlayService.show();
    // this._socialAuthService.signIn(GoogleLoginProvider.PROVIDER_ID);
  }

  googleSignIn() {
    this.platform = 'google';
    this._overlayService.show();
    this._socialAuthService.signIn(GoogleLoginProvider.PROVIDER_ID);
  }

  fbSignIn() {
    this.platform = 'facebook';
    this._overlayService.show();
    this._socialAuthService.signIn(FacebookLoginProvider.PROVIDER_ID);
  }

  onSubmit() {
    // This used to navigate straight to /dashboard for any address ending in
    // '.com', with no API call and no credential check of any kind. There is no
    // password login on the API side -- accounts are created through a social
    // provider and have an empty Password column -- so the form could only ever
    // have been a way in without signing in.
    this.errorMessage =
      'Email and password sign-in is not available. Please use Google or Facebook.';
  }
}
