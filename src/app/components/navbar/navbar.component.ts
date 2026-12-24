import { StorageService } from './../../services/storage/storage.service';
import { Component, OnInit, ElementRef } from '@angular/core';
import { ROUTES } from '../sidebar/sidebar.component';
import { Location, LocationStrategy, PathLocationStrategy } from '@angular/common';
import { Router } from '@angular/router';
import { UserLoginResponse } from 'src/app/models/users';
import { Constants } from 'src/app/variables/constants';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss']
})
export class NavbarComponent implements OnInit {
  public focus;
  public listTitles: any[];
  public location: Location;
  firstname = '';
  profileUrl = '';

  constructor(location: Location,  private element: ElementRef, private router: Router, private _storageService: StorageService) {
    this.location = location;
  }

  ngOnInit() {
    let userSessionDetails = this._storageService.getSession(Constants.SessionKey);
    if(userSessionDetails == undefined || userSessionDetails == '')
    {
      this.router.navigate(['login']);
    }
    let userDetails: UserLoginResponse = JSON.parse(userSessionDetails);
    this.firstname = userDetails.userName;
    this.profileUrl = userDetails.profileUrl;
    this.listTitles = ROUTES.filter(listTitle => listTitle);
  }
  /**
   * Title for the current route.
   *
   * This only matched exact paths in ROUTES, so anything deeper -- /poll/new,
   * /survey/results/:id, /user-profile -- fell through to the catch-all and
   * every one of them claimed to be "Dashboard". Deeper routes now get their
   * own name, and an unknown route falls back to the section it sits under
   * rather than to Dashboard.
   */
  getTitle(): string {
    let path = this.location.prepareExternalUrl(this.location.path());
    if (path.charAt(0) === '#') {
      path = path.slice(1);
    }

    const exact: { [key: string]: string } = {
      '/dashboard': 'Dashboard',
      '/poll': 'Polls',
      '/poll/new': 'New poll',
      '/survey': 'Surveys',
      '/survey/new': 'New survey',
      '/user-profile': 'Profile',
    };
    if (exact[path]) {
      return exact[path];
    }

    const prefix: Array<[string, string]> = [
      ['/poll/results/', 'Poll results'],
      ['/poll/view/', 'Vote'],
      ['/survey/results/', 'Survey feedback'],
      ['/survey/feedback/', 'Response'],
      ['/survey/view/', 'Survey'],
      ['/success/', 'Published'],
    ];
    for (const [start, title] of prefix) {
      if (path.startsWith(start)) {
        return title;
      }
    }

    // Unknown but under a known section: name the section.
    if (path.startsWith('/survey')) return 'Surveys';
    if (path.startsWith('/poll')) return 'Polls';
    return 'Dashboard';
  }

  readonly themes = [
    { value: 'system', label: 'System' },
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
  ];
  theme = localStorage.getItem('fs-theme') || 'system';

  // "system" removes the attribute so the OS setting applies again.
  setTheme(value: string) {
    this.theme = value;
    localStorage.setItem('fs-theme', value);
    if (value === 'system') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', value);
    }
  }

  getLink(){
    var titlee = this.location.prepareExternalUrl(this.location.path());
    return titlee || '/dashboard';
  }

}
