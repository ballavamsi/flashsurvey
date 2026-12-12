import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { OverlayService } from 'src/app/components/overlay/overlay.service';
import { SurveyService } from 'src/app/services/survey/survey.service';
import {
  UserSurveyFeedbackResponseModel,
  UserSurveyFeedbacks,
  SurveyMetricsViewModel,
  QuestionMetricsViewModel,
} from 'src/app/models/survey';

/** A single answer row, with everything the template needs precomputed. */
export interface AnswerRow {
  label: string;
  count: number;
  pct: number;
  leading: boolean;
  /** Scale position, used to keep scale questions in numeric order. */
  order: number;
}

@Component({
  selector: 'app-result-survey',
  templateUrl: './result-survey.component.html',
  styleUrls: ['./result-survey.component.scss'],
})
export class ResultSurveyComponent {
  surveyTitle = '';
  userFeedbacks: UserSurveyFeedbacks[];
  feedbackMetrics: QuestionMetricsViewModel[];
  routeGuid: string;
  showGraphs = false;

  pageNumber = 0;
  pageSize = 10;
  totalFeedbacks = 0;
  currentPage = 0;
  totalPages = 1;

  /** Question types that report an average rather than a distribution. */
  private static readonly SCALE_TYPES = ['slider', 'rangeslider', 'rangeslider2'];

  constructor(
    private _activateRoute: ActivatedRoute,
    private _snackBar: MatSnackBar,
    private _router: Router,
    private _overlayService: OverlayService,
    private _surveyService: SurveyService
  ) {
    this._activateRoute.params.subscribe((data) => {
      this.routeGuid = data['id'];
      this.getSurveyFeedbacks(this.routeGuid);
    });
  }

  getSurveyFeedbacks(surveyGuid: string) {
    this._overlayService.show();
    this._surveyService
      .getSurveyFeedbacks(surveyGuid, this.pageNumber, this.pageSize)
      .subscribe(
        (data: UserSurveyFeedbackResponseModel) => {
          this.surveyTitle = data.surveyTitle;
          this.userFeedbacks = data.feedbacks;
          this.totalFeedbacks = data.total;
          this.totalPages = Math.ceil(this.totalFeedbacks / this.pageSize);
          this._overlayService.hide();
        },
        (error) => {
          this._overlayService.hide();
          this.openDismiss(error.error, 'Dismiss');
        }
      );
  }

  getCurrentPageSurveys(pagenumber) {
    this.pageNumber = pagenumber;
    this.currentPage = pagenumber;
    this.getSurveyFeedbacks(this.routeGuid);
  }

  /**
   * Loads the per-question summary the first time it is asked for.
   *
   * The previous version called renderChart() immediately after subscribing,
   * which then polled on a 20 second setInterval waiting for the response to
   * land -- so the charts took up to 20 seconds to appear, and the interval
   * leaked if the request failed. Rendering now happens when the data arrives.
   */
  toggleGraphs() {
    this.showGraphs = !this.showGraphs;
    if (!this.showGraphs || this.feedbackMetrics) {
      return;
    }

    this._overlayService.show();
    this._surveyService.getSurveyGraph(this.routeGuid).subscribe(
      (data: SurveyMetricsViewModel) => {
        this.feedbackMetrics = data?.questions ?? [];
        this._overlayService.hide();
      },
      (error) => {
        this.feedbackMetrics = [];
        this._overlayService.hide();
        this.openDismiss(error.error, 'Dismiss');
      }
    );
  }

  isScale(q: QuestionMetricsViewModel): boolean {
    return ResultSurveyComponent.SCALE_TYPES.indexOf(q?.questionType) !== -1;
  }

  /**
   * How many answers the question received.
   *
   * The two question families report differently. For choices, optionCount is
   * a real count per option, so the total is their sum. For sliders the API
   * returns one row per respondent and sets optionCount to the SCORE rather
   * than a count (SurveyMetricsP.forSliderAverage), so the total is simply the
   * number of rows.
   */
  totalFor(q: QuestionMetricsViewModel): number {
    const opts = q?.options ?? [];
    return this.isScale(q)
      ? opts.length
      : opts.reduce((sum, o) => sum + (o.optionCount || 0), 0);
  }

  /**
   * Mean score for the slider-style questions.
   *
   * optionAverage comes back as 0 from the API, so it cannot be used. On a
   * scale question optionId *is* the score and optionCount is how many people
   * gave it, which makes the mean a weighted average over the two.
   */
  averageOf(q: QuestionMetricsViewModel): string {
    const opts = q?.options ?? [];
    if (!opts.length) {
      return '—';
    }
    // One row per respondent, with optionId holding that person's score.
    const sum = opts.reduce((acc, o) => acc + (o.optionId || 0), 0);
    return (sum / opts.length).toFixed(1);
  }

  /** The "1 to 10" bounds, read from the question's own min/max options. */
  scaleRange(q: QuestionMetricsViewModel): string {
    const orig = (q as any)?.originalQuestionOptions ?? [];
    const find = (k: string) =>
      orig.find((o) => (o.optionKey || '').toLowerCase() === k)?.optionValue;
    const min = find('min');
    const max = find('max');
    return min && max ? min + ' to ' + max : '';
  }

  /**
   * One tally row per option. Replaces four chart.js chart types -- horizontal
   * bar, line, two-line and scatter -- with the component the poll results
   * page already uses, so an answer distribution looks the same everywhere.
   * A canvas was also invisible to assistive technology.
   */
  rowsFor(q: QuestionMetricsViewModel): AnswerRow[] {
    const opts = q?.options ?? [];
    if (!opts.length) {
      return [];
    }

    const total = this.totalFor(q);

    if (this.isScale(q)) {
      // Each row is one person's answer, so group by score to get a real
      // distribution. Counting the rows per score is the only way to do this:
      // optionCount repeats the score instead of counting anything.
      const byScore = new Map<number, number>();
      opts.forEach((o) => {
        const score = o.optionId || 0;
        byScore.set(score, (byScore.get(score) || 0) + 1);
      });

      const peak = Math.max(...byScore.values());
      return [...byScore.entries()]
        .map(([score, people]) => ({
          label: String(score),
          count: people,
          pct: total ? Math.round((people / total) * 100) : 0,
          leading: people === peak && peak > 0,
          order: score,
        }))
        // Scale order, not popularity: sorting 1-to-10 by count is nonsense.
        .sort((a, b) => a.order - b.order);
    }

    const max = opts.reduce((m, o) => Math.max(m, o.optionCount || 0), 0);
    return opts
      .map((o) => ({
        label: o.optionText ?? String(o.optionId ?? ''),
        count: o.optionCount || 0,
        pct: total ? Math.round(((o.optionCount || 0) / total) * 100) : 0,
        leading: (o.optionCount || 0) === max && max > 0,
        order: o.optionId || 0,
      }))
      .sort((a, b) => b.count - a.count);
  }

  getSurveyUserFeedback(surveyUserGuid: string) {
    this._router.navigate(['survey/feedback/', surveyUserGuid]);
  }

  counter(i: number) {
    return new Array(i);
  }

  openDismiss(message: string, buttontext: string) {
    this._snackBar.open(message, buttontext, { duration: 3000 });
  }
}
