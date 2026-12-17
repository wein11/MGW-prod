package com.mgwprod.collab.repository;

import com.mgwprod.catalog.model.Beat;
import com.mgwprod.catalog.repository.BeatRepository;
import com.mgwprod.collab.model.Topline;
import com.mgwprod.users.model.Role;
import com.mgwprod.users.model.User;
import com.mgwprod.users.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase.Replace.NONE;

@DataJpaTest
@AutoConfigureTestDatabase(replace = NONE)
class ToplineRepositoryTest {

    @Autowired
    private ToplineRepository toplineRepository;

    @Autowired
    private BeatRepository beatRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TestEntityManager entityManager;

    @Test
    void findByBeatIdReturnsOnlyToplinesForThatBeat() {
        User artist = new User();
        artist.setEmail("artist-topline-repo-test@example.com");
        artist.setPasswordHash("hash");
        artist.setDisplayName("Artist");
        artist.setRole(Role.ARTIST);
        artist.setCreatedAt(Instant.now());
        User savedArtist = userRepository.save(artist);

        Beat beat = new Beat();
        beat.setProducerId(savedArtist.getId());
        beat.setTitle("Trap Beat");
        beat.setGenre("Trap");
        beat.setBpm(140);
        beat.setAudioUrl("https://soundcloud.com/example/trap-beat");
        Beat savedBeat = beatRepository.save(beat);

        Topline topline = new Topline();
        topline.setArtistId(savedArtist.getId());
        topline.setBeat(savedBeat);
        topline.setAudioUrl("https://soundcloud.com/example/topline");
        toplineRepository.save(topline);

        List<Topline> result = toplineRepository.findByBeatId(savedBeat.getId());

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getArtistId()).isEqualTo(savedArtist.getId());
    }

    @Test
    void toplineLoadsArtistFromArtistId() {
        User artist = new User();
        artist.setEmail("artist-topline-name-test@example.com");
        artist.setPasswordHash("hash");
        artist.setDisplayName("Kira Beats");
        artist.setRole(Role.ARTIST);
        artist.setCreatedAt(Instant.now());
        User savedArtist = userRepository.save(artist);

        Beat beat = new Beat();
        beat.setProducerId(savedArtist.getId());
        beat.setTitle("Trap Beat");
        beat.setGenre("Trap");
        beat.setBpm(140);
        beat.setAudioUrl("https://soundcloud.com/example/trap-beat-2");
        Beat savedBeat = beatRepository.save(beat);

        Topline topline = new Topline();
        topline.setArtistId(savedArtist.getId());
        topline.setBeat(savedBeat);
        topline.setAudioUrl("https://soundcloud.com/example/topline-2");
        Topline saved = toplineRepository.save(topline);
        // flush + clear: fuerza a releer el topline de la base, como en un request nuevo.
        entityManager.flush();
        entityManager.clear();

        Topline reloaded = toplineRepository.findById(saved.getId()).orElseThrow();

        assertThat(reloaded.getArtist().getDisplayName()).isEqualTo("Kira Beats");
    }
}
