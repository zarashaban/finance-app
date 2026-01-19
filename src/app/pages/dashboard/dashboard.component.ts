import { Component } from '@angular/core';

@Component({
  standalone: true,
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent {
  balance = 24560;
  income = 8200;
  expense = 4350;
  saving =2589;
  totalbalance=3000;
}
