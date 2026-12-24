import { Component, OnDestroy, OnInit } from "@angular/core";
import { SocialAuthService } from "@abacritt/angularx-social-login";
import { StorageService } from "src/app/services/storage/storage.service";
import { ApiService } from "src/app/services/api/api.service";
import { finalize } from "rxjs/operators";

@Component({
  selector: "app-logout",
  templateUrl: "./logout.component.html",
  styleUrls: ["./logout.component.scss"],
})
export class LogoutComponent implements OnInit, OnDestroy {
  constructor(
    socialAuthService: SocialAuthService,
    storageService: StorageService,
    api: ApiService
  ) {
    // Tell the server first (the token is still in storage), then clear locally
    // even if the server cannot be reached.
    api.logout().pipe(finalize(() => {
      storageService.clearAllSession();
      socialAuthService.signOut();
    })).subscribe({ error: () => {} });
  }

  // bg-darker was an Argon body class; the page paints its own ground now.
  ngOnInit(): void {}

  ngOnDestroy(): void {}
}
