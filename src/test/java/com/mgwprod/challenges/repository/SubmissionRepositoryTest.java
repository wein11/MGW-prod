package com.mgwprod.challenges.repository;

import com.mgwprod.challenges.model.Challenge;
import com.mgwprod.challenges.model.Submission;
import com.mgwprod.users.model.Role;
import com.mgwprod.users.model.User;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase.Replace.ANY;

@DataJpaTest
@AutoConfigureTestDatabase(replace = ANY)
class SubmissionRepositoryTest {

    @Autowired
    private SubmissionRepository submissionRepository;

    @Autowired
    private ChallengeRepository challengeRepository;

    @Autowired
    private TestEntityManager entityManager;

    @Test
    void findByChallengeIdReturnsOnlyThatChallengesSubmissions() {
        // Con la relación Submission.producer, producer_id tiene que ser un usuario real.
        User producer = entityManager.persist(newUser("DJ Nova", "nova@test.com"));
        Challenge savedChallenge = saveChallenge();
        submissionRepository.save(newSubmission(savedChallenge, producer.getId()));
        submissionRepository.save(newSubmission(saveChallenge(), producer.getId()));

        List<Submission> result = submissionRepository.findByChallengeId(savedChallenge.getId());

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getProducerId()).isEqualTo(producer.getId());
    }

    @Test
    void submissionLoadsProducerFromProducerId() {
        User producer = entityManager.persist(newUser("DJ Nova", "nova@test.com"));
        Submission saved = submissionRepository.save(newSubmission(saveChallenge(), producer.getId()));
        // flush + clear: fuerza a releer la entrega de la base, como en un request nuevo.
        entityManager.flush();
        entityManager.clear();

        Submission reloaded = submissionRepository.findById(saved.getId()).orElseThrow();

        assertThat(reloaded.getProducer().getDisplayName()).isEqualTo("DJ Nova");
    }

    @Test
    void existsByChallengeIdAndProducerIdIsTrueOnlyForThatProducer() {
        User producer = entityManager.persist(newUser("DJ Nova", "nova@test.com"));
        User other = entityManager.persist(newUser("Kira Beats", "kira@test.com"));
        Challenge challenge = saveChallenge();
        submissionRepository.save(newSubmission(challenge, producer.getId()));

        assertThat(submissionRepository.existsByChallengeIdAndProducerId(challenge.getId(), producer.getId())).isTrue();
        assertThat(submissionRepository.existsByChallengeIdAndProducerId(challenge.getId(), other.getId())).isFalse();
    }

    private Challenge saveChallenge() {
        Challenge challenge = new Challenge();
        challenge.setTitle("Boom bap con samples");
        challenge.setGenre("Boom bap");
        challenge.setBpm(90);
        challenge.setDeadline(Instant.now().plus(7, ChronoUnit.DAYS));
        challenge.setCreatedBy(1L);
        return challengeRepository.save(challenge);
    }

    private Submission newSubmission(Challenge challenge, Long producerId) {
        Submission submission = new Submission();
        submission.setChallenge(challenge);
        submission.setProducerId(producerId);
        submission.setAudioUrl("https://soundcloud.com/example/submission");
        return submission;
    }

    private User newUser(String displayName, String email) {
        User user = new User();
        user.setDisplayName(displayName);
        user.setEmail(email);
        user.setPasswordHash("hash");
        user.setRole(Role.ARTIST);
        return user;
    }
}
