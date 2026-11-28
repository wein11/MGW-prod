package com.mgwprod.catalog.repository;

import com.mgwprod.catalog.model.Beat;
import com.mgwprod.users.model.Role;
import com.mgwprod.users.model.User;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.test.context.TestPropertySource;
import tools.jackson.databind.ObjectMapper;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase.Replace.ANY;

@DataJpaTest
@AutoConfigureTestDatabase(replace = ANY)
@TestPropertySource(properties = "spring.jpa.hibernate.ddl-auto=create-drop")
class BeatRepositoryTest {

    @Autowired
    private BeatRepository beatRepository;

    @Autowired
    private TestEntityManager entityManager;

    @Test
    void findByProducerIdReturnsOnlyThatProducersBeats() {
        User producer = entityManager.persist(newUser("DJ Nova", "nova@test.com"));
        beatRepository.save(newBeat(producer.getId()));

        List<Beat> result = beatRepository.findByProducerId(producer.getId());

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getTitle()).isEqualTo("Trap Beat");
    }

    @Test
    void savedBeatKeepsDescription() {
        User producer = entityManager.persist(newUser("DJ Nova", "nova@test.com"));
        Beat beat = newBeat(producer.getId());
        beat.setDescription("Trap oscuro");
        beat = beatRepository.save(beat);
        entityManager.flush();
        entityManager.clear();

        Beat reloaded = beatRepository.findById(beat.getId()).orElseThrow();

        assertThat(reloaded.getDescription()).isEqualTo("Trap oscuro");
    }

    @Test
    void beatLoadsProducerFromProducerId() {
        User producer = entityManager.persist(newUser("DJ Nova", "nova@test.com"));
        Beat beat = beatRepository.save(newBeat(producer.getId()));
        // flush + clear: fuerza a que el beat se vuelva a leer de la base, como en un
        // request nuevo, en vez de devolver el objeto que ya está en memoria.
        entityManager.flush();
        entityManager.clear();

        Beat reloaded = beatRepository.findById(beat.getId()).orElseThrow();

        assertThat(reloaded.getProducer().getDisplayName()).isEqualTo("DJ Nova");
    }

    @Test
    void producerJsonHidesEmail() {
        User producer = entityManager.persist(newUser("DJ Nova", "nova@test.com"));
        Beat beat = beatRepository.save(newBeat(producer.getId()));
        entityManager.flush();
        entityManager.clear();

        String json = new ObjectMapper().writeValueAsString(beatRepository.findById(beat.getId()).orElseThrow());

        assertThat(json).contains("\"displayName\":\"DJ Nova\"");
        assertThat(json).doesNotContain("nova@test.com");
        assertThat(json).doesNotContain("passwordHash");
    }

    private Beat newBeat(Long producerId) {
        Beat beat = new Beat();
        beat.setProducerId(producerId);
        beat.setTitle("Trap Beat");
        beat.setGenre("Trap");
        beat.setBpm(140);
        beat.setAudioUrl("https://soundcloud.com/example/trap-beat");
        return beat;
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
