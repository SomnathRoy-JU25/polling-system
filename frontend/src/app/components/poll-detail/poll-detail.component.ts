import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { PollService } from '../../core/services/poll.service';
import { AuthService } from '../../core/services/auth.service';
import { Poll } from '../../core/models/poll.model';

@Component({
  selector: 'app-poll-detail',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './poll-detail.component.html',
  styleUrl: './poll-detail.component.css'
})
export class PollDetailComponent implements OnInit {
  poll: Poll | null = null;
  isLoading = true;
  errorMessage = '';
  isVoting = false;
  selectedChoiceId: number | null = null;
  
  constructor(
    private route: ActivatedRoute,
    private pollService: PollService,
    public authService: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.loadPoll(+id);
      }
    });
  }

  loadPoll(id: number) {
    this.isLoading = true;
    this.pollService.getPoll(id).subscribe({
      next: (poll) => {
        this.poll = poll;
        this.selectedChoiceId = poll.selectedChoice || null;
        this.isLoading = false;
      },
      error: (err) => {
        this.errorMessage = err.error?.message || 'Failed to load poll details';
        this.isLoading = false;
      }
    });
  }

  selectChoice(choiceId: number) {
    if (!this.poll?.isExpired && !this.poll?.selectedChoice && this.authService.isAuthenticated()) {
      this.selectedChoiceId = choiceId;
    } else if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/login']);
    }
  }

  castVote() {
    if (!this.poll || !this.selectedChoiceId || this.isVoting) return;

    this.isVoting = true;
    this.pollService.castVote(this.poll.id, this.selectedChoiceId).subscribe({
      next: (updatedPoll) => {
        this.poll = updatedPoll;
        this.isVoting = false;
      },
      error: (err) => {
        this.errorMessage = err.error?.message || 'Failed to cast vote';
        this.isVoting = false;
      }
    });
  }

  calculatePercentage(voteCount: number): number {
    if (!this.poll || this.poll.totalVotes === 0) return 0;
    return Math.round((voteCount / this.poll.totalVotes) * 100);
  }

  getWinningChoiceId(): number | null {
    if (!this.poll || this.poll.choices.length === 0) return null;
    if (this.poll.totalVotes === 0) return null;
    
    let winner = this.poll.choices[0];
    for (let i = 1; i < this.poll.choices.length; i++) {
      if (this.poll.choices[i].voteCount > winner.voteCount) {
        winner = this.poll.choices[i];
      }
    }
    return winner.id;
  }
}
