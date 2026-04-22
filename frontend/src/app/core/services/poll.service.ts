import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Poll, PollRequest, PagedResponse } from '../models/poll.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class PollService {
  private apiUrl = `${environment.apiUrl}/polls`;

  constructor(private http: HttpClient) { }

  getPolls(page: number, size: number): Observable<PagedResponse<Poll>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get<PagedResponse<Poll>>(this.apiUrl, { params });
  }

  createPoll(pollRequest: PollRequest): Observable<any> {
    return this.http.post(this.apiUrl, pollRequest);
  }

  getPoll(pollId: number): Observable<Poll> {
    return this.http.get<Poll>(`${this.apiUrl}/${pollId}`);
  }

  castVote(pollId: number, choiceId: number): Observable<Poll> {
    return this.http.post<Poll>(`${this.apiUrl}/${pollId}/votes`, { choiceId });
  }
}
