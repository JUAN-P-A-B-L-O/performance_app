package com.juan.performanceApp.gym.infrastructure.persistence.entity;

import com.fasterxml.jackson.databind.JsonNode;
import com.juan.performanceApp.user.infrastructure.persistence.entity.UserEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapsId;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "gym_snapshots")
public class GymSnapshotEntity {

    @Id
    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @MapsId
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private UserEntity user;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "snapshot_data", nullable = false, columnDefinition = "jsonb")
    private JsonNode snapshotData;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false, insertable = false, updatable = false)
    private Instant updatedAt;

    protected GymSnapshotEntity() {
    }

    public GymSnapshotEntity(UserEntity user, JsonNode snapshotData) {
        this.user = user;
        this.userId = user.getId();
        this.snapshotData = snapshotData;
    }

    public UUID getUserId() {
        return userId;
    }

    public UserEntity getUser() {
        return user;
    }

    public JsonNode getSnapshotData() {
        return snapshotData;
    }

    public void setSnapshotData(JsonNode snapshotData) {
        this.snapshotData = snapshotData;
    }
}
