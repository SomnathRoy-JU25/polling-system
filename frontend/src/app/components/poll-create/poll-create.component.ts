import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormArray, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { PollService } from '../../core/services/poll.service';

@Component({
  selector: 'app-poll-create',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './poll-create.component.html',
  styleUrl: './poll-create.component.css'
})
export class PollCreateComponent {
  pollForm: FormGroup;
  isLoading = false;
  errorMessage = '';

  constructor(
    private fb: FormBuilder,
    private pollService: PollService,
    private router: Router
  ) {
    this.pollForm = this.fb.group({
      question: ['', [Validators.required, Validators.maxLength(255)]],
      choices: this.fb.array([
        this.createChoice(),
        this.createChoice()
      ]),
      pollLength: this.fb.group({
        days: [1, [Validators.required, Validators.min(0), Validators.max(14)]],
        hours: [0, [Validators.required, Validators.min(0), Validators.max(23)]]
      })
    });
  }

  get choices() {
    return this.pollForm.get('choices') as FormArray;
  }

  createChoice(): FormGroup {
    return this.fb.group({
      text: ['', [Validators.required, Validators.maxLength(255)]]
    });
  }

  addChoice() {
    if (this.choices.length < 6) {
      this.choices.push(this.createChoice());
    }
  }

  removeChoice(index: number) {
    if (this.choices.length > 2) {
      this.choices.removeAt(index);
    }
  }

  onSubmit() {
    if (this.pollForm.invalid) return;

    this.isLoading = true;
    this.errorMessage = '';

    const formValue = this.pollForm.value;
    const pollRequest = {
      question: formValue.question,
      choices: formValue.choices,
      pollLength: {
        days: formValue.pollLength.days,
        hours: formValue.pollLength.hours
      }
    };

    this.pollService.createPoll(pollRequest).subscribe({
      next: () => {
        this.router.navigate(['/']);
      },
      error: (err) => {
        this.errorMessage = err.error?.message || 'Failed to create poll';
        this.isLoading = false;
      }
    });
  }
}
