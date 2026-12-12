import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-landing',
  templateUrl: './landing.component.html',
  styleUrls: ['./landing.component.scss']
})
export class LandingComponent implements OnInit {

  constructor() { }

  // body.bg-white was an Argon class, and it forced a white page even in dark
  // mode. The page paints its own ground from tokens now.
  ngOnInit(): void {}

  ngOnDestroy(): void {}

}
