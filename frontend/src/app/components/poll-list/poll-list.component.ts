import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { PollService } from '../../core/services/poll.service';
import { Poll } from '../../core/models/poll.model';

@Component({
  selector: 'app-poll-list',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './poll-list.component.html',
  styleUrl: './poll-list.component.css'
})
export class PollListComponent implements OnInit {
  polls: Poll[] = [];
  page = 0;
  size = 10;
  isLast = false;
  isLoading = false;

  constructor(private pollService: PollService) {}

  ngOnInit() {
    this.loadPolls();
  }

  loadPolls(append = false) {
    if (this.isLoading) return;
    this.isLoading = true;

    this.pollService.getPolls(this.page, this.size).subscribe({
      next: (response) => {
        if (append) {
          this.polls = [...this.polls, ...response.content];
        } else {
          this.polls = response.content;
        }
        this.isLast = response.last;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  loadMore() {
    if (!this.isLast) {
      this.page++;
      this.loadPolls(true);
    }
  }

  getWinningChoice(poll: Poll) {
    if (!poll.choices || poll.choices.length === 0) return null;
    return poll.choices.reduce((prev, current) => 
      (prev.voteCount > current.voteCount) ? prev : current
    );
  }
}
