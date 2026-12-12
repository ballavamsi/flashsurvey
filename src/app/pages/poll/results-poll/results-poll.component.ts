import { Component } from '@angular/core';
import { OverlayService } from 'src/app/components/overlay/overlay.service';
import { ActivatedRoute } from '@angular/router';
import { PollResult, GraphResult } from 'src/app/models/poll';
import { PollService } from 'src/app/services/poll/poll.service';
import { MatSnackBar } from '@angular/material/snack-bar';

/** One row of the tally, with everything the template needs precomputed. */
export interface TallyRow {
  label: string;
  count: number;
  pct: number;
  leading: boolean;
}

@Component({
  selector: 'app-results-poll',
  templateUrl: './results-poll.component.html',
  styleUrls: ['./results-poll.component.scss'],
})
export class ResultsPollComponent {
  public responseData = new PollResult();
  public rows: TallyRow[] = [];
  public regions: TallyRow[] = [];
  public total = 0;
  public leader: TallyRow | null = null;
  public margin = 0;
  public loaded = false;
  public failed = false;

  constructor(
    private _overlayService: OverlayService,
    private _activateRoute: ActivatedRoute,
    private _pollService: PollService,
    private _snackBar: MatSnackBar
  ) {
    this._overlayService.show();

    this._activateRoute.params.subscribe((params) => {
      const routeGuid: string = params['id'];

      this._pollService.result(routeGuid).subscribe(
        (data: PollResult) => {
          this.responseData = data;
          this.rows = this.toTally(data?.options);
          this.regions = this.toTally(data?.regions);
          this.total = this.rows.reduce((sum, r) => sum + r.count, 0);
          this.leader = this.rows.length ? this.rows[0] : null;
          // Gap between first and second, which is the thing people actually
          // want to know and the old chart never said.
          this.margin =
            this.rows.length > 1 ? this.rows[0].pct - this.rows[1].pct : 0;
          this.loaded = true;
          this._overlayService.hide();
        },
        () => {
          this.failed = true;
          this.loaded = true;
          this._overlayService.hide();
          this._snackBar.open('We could not find that poll.', 'Dismiss', {
            duration: 4000,
          });
        }
      );
    });
  }

  /**
   * Replaces the chart.js horizontal bar chart. A canvas is invisible to
   * assistive technology and the whole library was being loaded for one graph;
   * a sorted list with meters says the same thing in real text.
   */
  private toTally(source: GraphResult[] | undefined): TallyRow[] {
    if (!source || !source.length) {
      return [];
    }

    const total = source.reduce((sum, o) => sum + (o.count || 0), 0);
    const max = source.reduce((m, o) => Math.max(m, o.count || 0), 0);

    return source
      .map((o) => ({
        label: o.label,
        count: o.count || 0,
        // Share of all votes, so the bars add up to 100%.
        pct: total ? Math.round(((o.count || 0) / total) * 100) : 0,
        leading: (o.count || 0) === max && max > 0,
      }))
      .sort((a, b) => b.count - a.count);
  }
}
