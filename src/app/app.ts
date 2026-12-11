import { Component } from '@angular/core';
import { BreathReveal } from './breath-reveal/breath-reveal';

@Component({
  selector: 'app-root',
  imports: [BreathReveal],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {}
