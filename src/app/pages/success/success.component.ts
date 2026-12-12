import { Component, OnInit } from '@angular/core';
import { OverlayService } from 'src/app/components/overlay/overlay.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-success',
  templateUrl: './success.component.html',
  styleUrls: ['./success.component.scss']
})
export class SuccessComponent implements OnInit {

  sharinglink = '';
  resultsLink = '';
  type = '';
  routeGuid = '';
  constructor(private _overlayService: OverlayService, private _snackBar: MatSnackBar, private _activateRoute: ActivatedRoute) {
    this._overlayService.show();
    this._activateRoute.params.subscribe((data) => {
      this.routeGuid = data['id'];
      this.type = data['type'];

      switch (this.type) {
        case 'survey':
          this.sharinglink = this.generateSurveyLink('view',this.routeGuid);
          this.resultsLink = this.generateSurveyLink('results',this.routeGuid);
          break;
        case 'poll':
          this.sharinglink = this.generatePollLink('view',this.routeGuid);
          this.resultsLink = this.generatePollLink('results',this.routeGuid);
          break;
        default:
          this.sharinglink = this.generateSurveyLink('view',this.routeGuid);
          this.resultsLink = this.generateSurveyLink('results',this.routeGuid);
          break;
      }
      this._overlayService.hide();
    });
  }

  ngOnInit() { }

  generatePollLink(linkType:string, shareId: string): string {
    return window.location.origin + `/poll/${linkType}/${shareId}`;
  }

  generateSurveyLink(linkType:string,shareId: string): string {
    return window.location.origin + `/survey/${linkType}/${shareId}`;
  }

  onCopyClick(linkType:string){
    if(linkType === 'view'){
      this.copyToClipboard(this.sharinglink, 'view');
    }
    else {
      this.copyToClipboard(this.resultsLink, 'results');
    }
  }

  /** Which link was last copied, so the button can confirm it. */
  copied: '' | 'view' | 'results' = '';

  /**
   * document.execCommand('copy') is deprecated and was doing a hidden-textarea
   * dance to work at all. The async Clipboard API is the supported route; the
   * old approach stays as a fallback for browsers without it or where the page
   * is not a secure context.
   */
  copyToClipboard(data: string, which: 'view' | 'results' = 'view') {
    const confirm = () => {
      this.copied = which;
      // Feedback on the control itself, not only in a snackbar that may be
      // missed; it reverts so the button never lies about current state.
      setTimeout(() => (this.copied = ''), 2000);
      this._snackBar.open('Link copied', 'Dismiss', { duration: 2000 });
    };

    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(data).then(confirm, () => this.legacyCopy(data, confirm));
      return;
    }
    this.legacyCopy(data, confirm);
  }

  private legacyCopy(data: string, done: () => void) {
    const box = document.createElement('textarea');
    box.style.position = 'fixed';
    box.style.opacity = '0';
    box.value = data;
    document.body.appendChild(box);
    box.focus();
    box.select();
    try {
      document.execCommand('copy');
      done();
    } finally {
      document.body.removeChild(box);
    }
  }

}
