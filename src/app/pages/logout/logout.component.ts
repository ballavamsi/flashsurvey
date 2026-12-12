import { Component, OnDestroy, OnInit } from "@angular/core";
import { SocialAuthService } from "@abacritt/angularx-social-login";
import { StorageService } from "src/app/services/storage/storage.service";

@Component({
  selector: "app-logout",
  templateUrl: "./logout.component.html",
  styleUrls: ["./logout.component.scss"],
})
export class LogoutComponent implements OnInit, OnDestroy {
  constructor(
    socialAuthService: SocialAuthService,
    storageService: StorageService
  ) {
    storageService.clearAllSession();
    socialAuthService.signOut();
  }

  // bg-darker was an Argon body class; the page paints its own ground now.
  ngOnInit(): void {}

  ngOnDestroy(): void {}
}
