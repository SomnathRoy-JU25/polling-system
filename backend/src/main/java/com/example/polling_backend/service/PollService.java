package com.example.polling_backend.service;

import com.example.polling_backend.exception.BadRequestException;
import com.example.polling_backend.exception.ResourceNotFoundException;
import com.example.polling_backend.model.*;
import com.example.polling_backend.payload.ChoiceResponse;
import com.example.polling_backend.payload.PagedResponse;
import com.example.polling_backend.payload.PollRequest;
import com.example.polling_backend.payload.PollResponse;
import com.example.polling_backend.repository.PollRepository;
import com.example.polling_backend.repository.UserRepository;
import com.example.polling_backend.repository.VoteRepository;
import com.example.polling_backend.security.UserPrincipal;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class PollService {

    @Autowired
    private PollRepository pollRepository;

    @Autowired
    private VoteRepository voteRepository;

    @Autowired
    private UserRepository userRepository;

    public PagedResponse<PollResponse> getAllPolls(UserPrincipal currentUser, int page, int size) {
        validatePageNumberAndSize(page, size);

        Pageable pageable = PageRequest.of(page, size, Sort.Direction.DESC, "createdAt");
        Page<Poll> polls = pollRepository.findAll(pageable);

        if(polls.getNumberOfElements() == 0) {
            return new PagedResponse<>(List.of(), polls.getNumber(),
                    polls.getSize(), polls.getTotalElements(), polls.getTotalPages(), polls.isLast());
        }

        List<Long> pollIds = polls.map(Poll::getId).getContent();
        Map<Long, Long> pollUserVoteMap = getPollUserVoteMap(currentUser, pollIds);

        List<PollResponse> pollResponses = polls.map(poll -> {
            return mapToPollResponse(poll, pollUserVoteMap.get(poll.getId()));
        }).getContent();

        return new PagedResponse<>(pollResponses, polls.getNumber(),
                polls.getSize(), polls.getTotalElements(), polls.getTotalPages(), polls.isLast());
    }

    public Poll createPoll(PollRequest pollRequest, UserPrincipal currentUser) {
        Poll poll = new Poll();
        poll.setQuestion(pollRequest.getQuestion());

        pollRequest.getChoices().forEach(choiceRequest -> {
            poll.addOption(new PollOption(choiceRequest.getText()));
        });

        Instant now = Instant.now();
        Instant expirationDateTime = now.plus(Duration.ofDays(pollRequest.getPollLength().getDays()))
                .plus(Duration.ofHours(pollRequest.getPollLength().getHours()));

        poll.setExpiresAt(expirationDateTime);
        poll.setCreatedBy(currentUser.getId());

        return pollRepository.save(poll);
    }

    public PollResponse getPollById(Long pollId, UserPrincipal currentUser) {
        Poll poll = pollRepository.findById(pollId).orElseThrow(
                () -> new ResourceNotFoundException("Poll", "id", pollId));

        Long userVoteChoiceId = null;
        if(currentUser != null) {
            userVoteChoiceId = voteRepository.findByUserIdAndPollId(currentUser.getId(), pollId)
                    .map(vote -> vote.getPollOption().getId())
                    .orElse(null);
        }

        return mapToPollResponse(poll, userVoteChoiceId);
    }

    @Transactional
    public PollResponse castVoteAndGetUpdatedPoll(Long pollId, Long choiceId, UserPrincipal currentUser) {
        Poll poll = pollRepository.findById(pollId)
                .orElseThrow(() -> new ResourceNotFoundException("Poll", "id", pollId));

        if(poll.getExpiresAt().isBefore(Instant.now())) {
            throw new BadRequestException("Sorry! This Poll has already expired");
        }

        User user = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", currentUser.getId()));

        PollOption selectedChoice = poll.getOptions().stream()
                .filter(choice -> choice.getId().equals(choiceId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Choice", "id", choiceId));

        Vote vote = new Vote();
        vote.setPoll(poll);
        vote.setUser(user);
        vote.setPollOption(selectedChoice);

        try {
            voteRepository.save(vote);
            
            selectedChoice.setVoteCount(selectedChoice.getVoteCount() + 1);
            pollRepository.save(poll);
        } catch (DataIntegrityViolationException ex) {
            throw new BadRequestException("Sorry! You have already cast your vote in this poll");
        }

        return mapToPollResponse(poll, selectedChoice.getId());
    }

    private void validatePageNumberAndSize(int page, int size) {
        if(page < 0) {
            throw new BadRequestException("Page number cannot be less than zero.");
        }

        if(size > 50) {
            throw new BadRequestException("Page size must not be greater than 50");
        }
    }

    private Map<Long, Long> getPollUserVoteMap(UserPrincipal currentUser, List<Long> pollIds) {
        if(currentUser != null) {
            List<Vote> userVotes = voteRepository.findByUserIdAndPollIdIn(currentUser.getId(), pollIds);
            return userVotes.stream()
                    .collect(Collectors.toMap(vote -> vote.getPoll().getId(), vote -> vote.getPollOption().getId()));
        }
        return Map.of();
    }

    private PollResponse mapToPollResponse(Poll poll, Long userVote) {
        PollResponse pollResponse = new PollResponse();
        pollResponse.setId(poll.getId());
        pollResponse.setQuestion(poll.getQuestion());
        pollResponse.setCreationDateTime(poll.getCreatedAt());
        pollResponse.setExpirationDateTime(poll.getExpiresAt());
        pollResponse.setCreatedBy(poll.getCreatedBy());

        Instant now = Instant.now();
        pollResponse.setExpired(poll.getExpiresAt().isBefore(now));

        List<ChoiceResponse> choiceResponses = poll.getOptions().stream().map(choice -> {
            return new ChoiceResponse(choice.getId(), choice.getText(), choice.getVoteCount() != null ? choice.getVoteCount() : 0);
        }).collect(Collectors.toList());

        pollResponse.setChoices(choiceResponses);
        pollResponse.setSelectedChoice(userVote);

        long totalVotes = pollResponse.getChoices().stream().mapToLong(ChoiceResponse::getVoteCount).sum();
        pollResponse.setTotalVotes(totalVotes);

        return pollResponse;
    }
}
