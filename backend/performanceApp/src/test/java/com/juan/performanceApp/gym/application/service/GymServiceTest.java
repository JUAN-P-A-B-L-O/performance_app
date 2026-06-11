package com.juan.performanceApp.gym.application.service;

import com.juan.performanceApp.auth.application.service.auth.CurrentAuthenticatedUserProvider;
import com.juan.performanceApp.gym.domain.model.GymSnapshot;
import com.juan.performanceApp.gym.domain.repository.GymSnapshotRepository;
import com.juan.performanceApp.user.application.service.UserService;
import com.juan.performanceApp.user.domain.model.User;
import com.juan.performanceApp.user.domain.repository.UserRepositoryI;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.NoOpPasswordEncoder;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.IntStream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class GymServiceTest {

    @Test
    void seedsSnapshotOnFirstAccessForAuthenticatedUser() {
        UUID userId = UUID.randomUUID();
        InMemoryGymSnapshotRepository snapshotRepository = new InMemoryGymSnapshotRepository();
        GymService service = new GymService(
                snapshotRepository,
                new StubCurrentAuthenticatedUserProvider(userId),
                userServiceFor(User.existing(userId, "Jane", "jane@example.com", "encoded")),
                new GymSnapshotSeedFactory()
        );

        GymSnapshot.UserProfile userProfile = service.getUserProfile();

        assertEquals(userId.toString(), userProfile.id());
        assertEquals("Jane", userProfile.name());
        assertTrue(service.listExercises().size() >= 10);
        assertEquals(3, service.listGoals().size());
        assertTrue(service.listGoals().stream().allMatch(goal -> goal.rule().startsWith("{")));
        assertEquals("Train 4 times in 7 days", service.listGoals().get(0).label());
        assertNotNull(snapshotRepository.findByUserId(userId));
    }

    @Test
    void seedsSnapshotOnlyOnceWhenFirstRequestsArriveConcurrently() throws Exception {
        UUID userId = UUID.randomUUID();
        ConcurrentFirstAccessRepository snapshotRepository = new ConcurrentFirstAccessRepository();
        GymService service = new GymService(
                snapshotRepository,
                new StubCurrentAuthenticatedUserProvider(userId),
                userServiceFor(User.existing(userId, "Jane", "jane@example.com", "encoded")),
                new GymSnapshotSeedFactory()
        );
        CountDownLatch ready = new CountDownLatch(6);
        CountDownLatch start = new CountDownLatch(1);

        List<Thread> requests = IntStream.range(0, 6)
                .mapToObj(ignored -> new Thread(() -> {
                    ready.countDown();
                    await(start);
                    service.getUserProfile();
                }))
                .toList();

        requests.forEach(Thread::start);
        assertTrue(ready.await(2, TimeUnit.SECONDS));
        start.countDown();

        for (Thread request : requests) {
            request.join(2_000);
        }

        assertEquals(1, snapshotRepository.saveCalls.get());
        assertNotNull(snapshotRepository.findByUserId(userId));
    }

    @Test
    void savesWorkoutInsideAuthenticatedUsersSnapshot() {
        UUID userId = UUID.randomUUID();
        InMemoryGymSnapshotRepository snapshotRepository = new InMemoryGymSnapshotRepository();
        GymService service = new GymService(
                snapshotRepository,
                new StubCurrentAuthenticatedUserProvider(userId),
                userServiceFor(User.existing(userId, "Jane", "jane@example.com", "encoded")),
                new GymSnapshotSeedFactory()
        );

        GymSnapshot.WorkoutSession workout = new GymSnapshot.WorkoutSession(
                "workout-test",
                "2026-05-19T12:00:00Z",
                "2026-05-19T13:00:00Z",
                60,
                "Good session",
                "day-1",
                java.util.List.of()
        );

        service.saveWorkout(workout.id(), workout);

        assertEquals("workout-test", service.getWorkout("workout-test").id());
    }

    @Test
    void rejectsSavingWorkoutWhenBodyIdDoesNotMatchResourceId() {
        UUID userId = UUID.randomUUID();
        InMemoryGymSnapshotRepository snapshotRepository = new InMemoryGymSnapshotRepository();
        GymService service = new GymService(
                snapshotRepository,
                new StubCurrentAuthenticatedUserProvider(userId),
                userServiceFor(User.existing(userId, "Jane", "jane@example.com", "encoded")),
                new GymSnapshotSeedFactory()
        );

        GymSnapshot.WorkoutSession workout = new GymSnapshot.WorkoutSession(
                "workout-body-id",
                "2026-05-19T12:00:00Z",
                "2026-05-19T13:00:00Z",
                60,
                "Good session",
                "day-1",
                java.util.List.of()
        );

        IllegalArgumentException error = assertThrows(
                IllegalArgumentException.class,
                () -> service.saveWorkout("workout-path-id", workout)
        );

        assertEquals("workout.id must match the resource identifier", error.getMessage());
    }

    @Test
    void listsMeasurementsSortedByDateAfterSavingNewEntries() {
        UUID userId = UUID.randomUUID();
        InMemoryGymSnapshotRepository snapshotRepository = new InMemoryGymSnapshotRepository();
        GymService service = new GymService(
                snapshotRepository,
                new StubCurrentAuthenticatedUserProvider(userId),
                userServiceFor(User.existing(userId, "Jane", "jane@example.com", "encoded")),
                new GymSnapshotSeedFactory()
        );

        service.saveMeasurement(new GymSnapshot.MeasurementEntry(
                "measure-3",
                "2024-07-31",
                83.0,
                null,
                null,
                null,
                null,
                List.of()
        ));

        List<GymSnapshot.MeasurementEntry> measurements = service.listMeasurements();

        assertEquals(List.of("2024-07-31", "2024-08-01", "2024-08-05"), measurements.stream().map(GymSnapshot.MeasurementEntry::date).toList());
    }

    @Test
    void updatesAndDeletesMeasurementsInsideAuthenticatedUsersSnapshot() {
        UUID userId = UUID.randomUUID();
        InMemoryGymSnapshotRepository snapshotRepository = new InMemoryGymSnapshotRepository();
        GymService service = new GymService(
                snapshotRepository,
                new StubCurrentAuthenticatedUserProvider(userId),
                userServiceFor(User.existing(userId, "Jane", "jane@example.com", "encoded")),
                new GymSnapshotSeedFactory()
        );

        GymSnapshot.MeasurementEntry saved = service.saveMeasurement(new GymSnapshot.MeasurementEntry(
                "measure-2",
                "2024-08-05",
                80.5,
                100.0,
                94.0,
                35.5,
                57.0,
                List.of(new GymSnapshot.ProgressPhoto("photo-1", "2024-08-05", "Front", "data:image/png;base64,abc"))
        ));

        assertEquals(80.5, saved.waist());
        assertEquals(1, saved.photos().size());
        assertEquals("photo-1", saved.photos().get(0).id());

        service.deleteMeasurement("measure-2");

        assertEquals(List.of("measure-1"), service.listMeasurements().stream().map(GymSnapshot.MeasurementEntry::id).toList());
    }

    private static UserService userServiceFor(User user) {
        return new UserService(new InMemoryUserRepository(user), NoOpPasswordEncoder.getInstance());
    }

    private static final class StubCurrentAuthenticatedUserProvider extends CurrentAuthenticatedUserProvider {
        private final UUID userId;

        private StubCurrentAuthenticatedUserProvider(UUID userId) {
            this.userId = userId;
        }

        @Override
        public UUID requireUserId() {
            return userId;
        }
    }

    private static final class InMemoryGymSnapshotRepository implements GymSnapshotRepository {
        private final Map<UUID, GymSnapshot> snapshots = new HashMap<>();

        @Override
        public GymSnapshot findByUserId(UUID userId) {
            return snapshots.get(userId);
        }

        @Override
        public GymSnapshot save(UUID userId, GymSnapshot snapshot) {
            snapshots.put(userId, snapshot);
            return snapshot;
        }
    }

    private static final class ConcurrentFirstAccessRepository implements GymSnapshotRepository {
        private final Map<UUID, GymSnapshot> snapshots = new HashMap<>();
        private final AtomicInteger saveCalls = new AtomicInteger();

        @Override
        public synchronized GymSnapshot findByUserId(UUID userId) {
            return snapshots.get(userId);
        }

        @Override
        public synchronized GymSnapshot save(UUID userId, GymSnapshot snapshot) {
            saveCalls.incrementAndGet();
            snapshots.put(userId, snapshot);
            return snapshot;
        }
    }

    private static void await(CountDownLatch latch) {
        try {
            latch.await();
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(exception);
        }
    }

    private static final class InMemoryUserRepository implements UserRepositoryI {
        private final User user;

        private InMemoryUserRepository(User user) {
            this.user = user;
        }

        @Override
        public User findByEmail(String email) {
            return user != null && user.getEmail().equals(email) ? user : null;
        }

        @Override
        public User findById(UUID id) {
            return user != null && user.getId().equals(id) ? user : null;
        }

        @Override
        public User create(User user) {
            return user;
        }

        @Override
        public User verifyByEmail(String email) {
            return user != null && user.getEmail().equals(email)
                    ? User.existing(user.getId(), user.getName(), user.getEmail(), user.getPasswordHash(), true)
                    : null;
        }

        @Override
        public User verifyById(UUID id) {
            return user != null && user.getId().equals(id)
                    ? User.existing(user.getId(), user.getName(), user.getEmail(), user.getPasswordHash(), true)
                    : null;
        }
    }
}
