package com.mgwprod.catalog.repository;

import com.mgwprod.catalog.model.Beat;
import com.mgwprod.catalog.model.BeatComment;
import com.mgwprod.users.model.Role;
import com.mgwprod.users.model.User;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.test.context.TestPropertySource;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase.Replace.ANY;

@DataJpaTest
@AutoConfigureTestDatabase(replace = ANY)
@TestPropertySource(properties = "spring.jpa.hibernate.ddl-auto=create-drop")
class BeatCommentRepositoryTest {

    @Autowired
    private BeatCommentRepository beatCommentRepository;

    @Autowired
    private BeatRepository beatRepository;

    @Autowired
    private TestEntityManager entityManager;

    @Test
    void findByBeatIdReturnsOnlyThatBeatsComments() {
        User producer = entityManager.persist(newUser("DJ Nova", "nova@test.com"));
        User author = entityManager.persist(newUser("Kira Beats", "kira@test.com"));
        Beat beat = new Beat();
        beat.setProducerId(producer.getId());
        beat.setTitle("Trap Beat");
        beat.setGenre("Trap");
        beat.setBpm(140);
        beat.setAudioUrl("https://soundcloud.com/example/trap-beat");
        beat = beatRepository.save(beat);

        BeatComment comment = new BeatComment();
        comment.setBeat(beat);
        comment.setAuthorId(author.getId());
        comment.setText("Está buenísimo el beat");
        beatCommentRepository.save(comment);

        List<BeatComment> result = beatCommentRepository.findByBeatId(beat.getId());

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getText()).isEqualTo("Está buenísimo el beat");
    }

    @Test
    void commentLoadsAuthorFromAuthorId() {
        User producer = entityManager.persist(newUser("DJ Nova", "nova@test.com"));
        User author = entityManager.persist(newUser("Kira Beats", "kira@test.com"));
        Beat beat = new Beat();
        beat.setProducerId(producer.getId());
        beat.setTitle("Trap Beat");
        beat.setGenre("Trap");
        beat.setBpm(140);
        beat.setAudioUrl("https://soundcloud.com/example/trap-beat");
        beat = beatRepository.save(beat);
        BeatComment comment = new BeatComment();
        comment.setBeat(beat);
        comment.setAuthorId(author.getId());
        comment.setText("Muy bueno");
        beatCommentRepository.save(comment);
        // Fuerza a releer de la base, como en un request nuevo.
        entityManager.flush();
        entityManager.clear();

        BeatComment reloaded = beatCommentRepository.findByBeatId(beat.getId()).get(0);

        assertThat(reloaded.getAuthor().getDisplayName()).isEqualTo("Kira Beats");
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
