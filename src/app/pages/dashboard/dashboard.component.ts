import { Component } from '@angular/core';
import { DashboardService } from 'src/app/services/dashboard/dashboard.service';
import { DashboardMetricTile } from 'src/app/models/dashboard';
import { OverlayService } from 'src/app/components/overlay/overlay.service';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
})
export class DashboardComponent {
  public loaded = false;
  public metricTile: DashboardMetricTile = {
    polls: 0,
    pollVotes: 0,
    surveys: 0,
    surveyFeedbacks: 0,
  };

  constructor(
    private _dashboardService: DashboardService,
    private _overlayService: OverlayService
  ) {
    this._overlayService.show();

    this._dashboardService.getDashboardTiles().subscribe(
      (data: DashboardMetricTile) => {
        this.metricTile = data ?? this.metricTile;
        this.loaded = true;
        this._overlayService.hide();
      },
      () => {
        // This previously assigned to this.metricTile.polls while metricTile
        // was still undefined, so a failed request threw instead of showing
        // zeroes. The field is initialised above now.
        this.loaded = true;
        this._overlayService.hide();
      }
    );
  }

  /** True when there is genuinely nothing to show, so the page can say so. */
  public get isEmpty(): boolean {
    const m = this.metricTile;
    return !m || (!m.polls && !m.pollVotes && !m.surveys && !m.surveyFeedbacks);
  }
}
