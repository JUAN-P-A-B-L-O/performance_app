import { ChangeEvent, useEffect, useMemo, useState } from "react";
import { useI18n } from "@/i18n/useI18n";
import styles from "./BodyMetricsPage.module.scss";
import { gymRepository } from "../../services/gymRepository";
import { BodyWeightEntry, MeasurementEntry, ProgressPhoto } from "../../domain/types";
import { calc7DayMovingAverage } from "../../domain/calculations";
import { SectionHeader } from "../../components/common/SectionHeader";
import { Card } from "../../components/common/Card";
import { Input } from "../../components/common/Input";
import { Button } from "../../components/common/Button";
import { TimeSeriesLineChart, TimeSeriesPoint } from "../../components/charts/TimeSeriesLineChart";
import {
  BodyMetricRangePreset,
  buildMeasurementSeries,
  calculateMetricDelta,
  filterBodyMetricEntries,
  measurementFields,
  MeasurementField,
} from "../../domain/bodyMetrics";

type TimelineEntry = {
  date: string;
  weight?: BodyWeightEntry;
  measurement?: MeasurementEntry;
};

const rangePresets: BodyMetricRangePreset[] = ["30d", "90d", "180d", "365d", "all"];
const metricColors: Record<MeasurementField, string> = {
  waist: "#0f766e",
  chest: "#2563eb",
  hips: "#c2410c",
  arms: "#7c3aed",
  thighs: "#be123c",
};

function createEmptyMeasurements(): Record<MeasurementField, string> {
  return {
    waist: "",
    chest: "",
    hips: "",
    arms: "",
    thighs: "",
  };
}

async function loadBodyMetrics() {
  const [weights, savedMeasurements] = await Promise.all([
    gymRepository.listBodyWeight(),
    gymRepository.listMeasurements(),
  ]);

  return {
    weights: [...weights].sort((a, b) => a.date.localeCompare(b.date)),
    measurements: [...savedMeasurements]
      .map((entry) => ({ ...entry, photos: entry.photos ?? [] }))
      .sort((a, b) => a.date.localeCompare(b.date)),
  };
}

export function BodyMetricsPage() {
  const { t, formatDate, formatNumber, translateValue } = useI18n();
  const [weightEntries, setWeightEntries] = useState<BodyWeightEntry[]>([]);
  const [measurementEntries, setMeasurementEntries] = useState<MeasurementEntry[]>([]);
  const [date, setDate] = useState("");
  const [weight, setWeight] = useState("");
  const [measurements, setMeasurements] = useState<Record<MeasurementField, string>>(createEmptyMeasurements());
  const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
  const [rangePreset, setRangePreset] = useState<BodyMetricRangePreset>("90d");

  const refresh = async () => {
    const loaded = await loadBodyMetrics();
    setWeightEntries(loaded.weights);
    setMeasurementEntries(loaded.measurements);
  };

  useEffect(() => {
    let isActive = true;

    void loadBodyMetrics().then((loaded) => {
      if (!isActive) {
        return;
      }
      setWeightEntries(loaded.weights);
      setMeasurementEntries(loaded.measurements);
    });

    return () => {
      isActive = false;
    };
  }, []);

  const latestMetricDate = useMemo(() => {
    return [...weightEntries, ...measurementEntries]
      .map((entry) => entry.date)
      .sort((a, b) => b.localeCompare(a))[0];
  }, [measurementEntries, weightEntries]);

  const filteredWeightEntries = useMemo(() => {
    return filterBodyMetricEntries(weightEntries, rangePreset, latestMetricDate);
  }, [latestMetricDate, rangePreset, weightEntries]);

  const filteredMeasurementEntries = useMemo(() => {
    return filterBodyMetricEntries(measurementEntries, rangePreset, latestMetricDate);
  }, [latestMetricDate, measurementEntries, rangePreset]);

  const weightSeries = useMemo<TimeSeriesPoint[]>(() => {
    return filteredWeightEntries.map((entry) => ({
      date: entry.date,
      label: formatDate(entry.date, { month: "short", day: "numeric" }),
      value: entry.weight,
    }));
  }, [filteredWeightEntries, formatDate]);

  const movingAverageSeries = useMemo<TimeSeriesPoint[]>(() => {
    const filteredDates = new Set(filteredWeightEntries.map((entry) => entry.date));
    return calc7DayMovingAverage(weightEntries)
      .filter((entry) => filteredDates.has(entry.date))
      .map((entry) => ({
        date: entry.date,
        label: formatDate(entry.date, { month: "short", day: "numeric" }),
        value: entry.avg,
      }));
  }, [filteredWeightEntries, formatDate, weightEntries]);

  const measurementSeries = useMemo(() => {
    return measurementFields.map((field) => ({
      field,
      data: buildMeasurementSeries(filteredMeasurementEntries, field).map((entry) => ({
        ...entry,
        label: formatDate(entry.date, { month: "short", day: "numeric" }),
      })),
    }));
  }, [filteredMeasurementEntries, formatDate]);

  const timeline = useMemo<TimelineEntry[]>(() => {
    const byDate = new Map<string, TimelineEntry>();

    for (const entry of weightEntries) {
      byDate.set(entry.date, {
        ...(byDate.get(entry.date) ?? { date: entry.date }),
        weight: entry,
      });
    }

    for (const entry of measurementEntries) {
      byDate.set(entry.date, {
        ...(byDate.get(entry.date) ?? { date: entry.date }),
        measurement: entry,
      });
    }

    return [...byDate.values()].sort((a, b) => b.date.localeCompare(a.date));
  }, [measurementEntries, weightEntries]);

  const photoCount = useMemo(() => {
    return measurementEntries.reduce((total, entry) => total + (entry.photos?.length ?? 0), 0);
  }, [measurementEntries]);

  const handlePhotoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) {
      return;
    }

    const loadedPhotos = await Promise.all(
      files.map(
        (file) =>
          new Promise<ProgressPhoto>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () =>
              resolve({
                id: `photo-${Date.now()}-${file.name}`,
                takenAt: date || new Date().toISOString().slice(0, 10),
                label: file.name,
                imageUrl: typeof reader.result === "string" ? reader.result : "",
              });
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(file);
          })
      )
    );

    setPhotos((current) => [...current, ...loadedPhotos.filter((photo) => photo.imageUrl)]);
    event.target.value = "";
  };

  const resetForm = () => {
    setDate("");
    setWeight("");
    setMeasurements(createEmptyMeasurements());
    setPhotos([]);
  };

  const handleAdd = async () => {
    if (!date) {
      return;
    }

    const normalizedWeight = weight ? Number(weight) : undefined;
    const normalizedMeasurements = measurementFields.reduce<Partial<Record<MeasurementField, number>>>((acc, field) => {
      const value = measurements[field];
      if (value) {
        acc[field] = Number(value);
      }
      return acc;
    }, {});

    if (
      normalizedWeight === undefined &&
      Object.keys(normalizedMeasurements).length === 0 &&
      photos.length === 0
    ) {
      return;
    }

    const existingWeight = weightEntries.find((entry) => entry.date === date);
    if (normalizedWeight !== undefined) {
      await gymRepository.addBodyWeight({
        id: existingWeight?.id ?? `bw-${Date.now()}`,
        date,
        weight: normalizedWeight,
      });
    }

    if (Object.keys(normalizedMeasurements).length > 0 || photos.length > 0) {
      const existingMeasurement = measurementEntries.find((entry) => entry.date === date);
      await gymRepository.saveMeasurement({
        id: existingMeasurement?.id ?? `measure-${Date.now()}`,
        date,
        waist: normalizedMeasurements.waist ?? existingMeasurement?.waist,
        chest: normalizedMeasurements.chest ?? existingMeasurement?.chest,
        hips: normalizedMeasurements.hips ?? existingMeasurement?.hips,
        arms: normalizedMeasurements.arms ?? existingMeasurement?.arms,
        thighs: normalizedMeasurements.thighs ?? existingMeasurement?.thighs,
        photos: [...(existingMeasurement?.photos ?? []), ...photos],
      });
    }

    resetForm();
    await refresh();
  };

  const handleRemoveDraftPhoto = (photoId: string) => {
    setPhotos((current) => current.filter((photo) => photo.id !== photoId));
  };

  const handleRemoveSavedPhoto = async (entry: MeasurementEntry, photoId: string) => {
    const remainingPhotos = (entry.photos ?? []).filter((photo) => photo.id !== photoId);
    const hasMeasurements = measurementFields.some((field) => typeof entry[field] === "number");

    if (!hasMeasurements && remainingPhotos.length === 0) {
      await gymRepository.deleteMeasurement(entry.id);
    } else {
      await gymRepository.saveMeasurement({
        ...entry,
        photos: remainingPhotos,
      });
    }

    await refresh();
  };

  return (
    <main className={styles.page}>
      <SectionHeader title={t("gym.body.title")} subtitle={t("gym.body.subtitle")} />

      <section className={styles.grid}>
        <Card>
          <h3>{t("gym.body.addEntry")}</h3>
          <div className={styles.formRow}>
            <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            <Input
              type="number"
              min="0"
              step="0.1"
              value={weight}
              onChange={(event) => setWeight(event.target.value)}
              placeholder={t("gym.body.weightPlaceholder")}
            />
            {measurementFields.map((field) => (
              <Input
                key={field}
                type="number"
                min="0"
                step="0.1"
                value={measurements[field]}
                onChange={(event) =>
                  setMeasurements((current) => ({
                    ...current,
                    [field]: event.target.value,
                  }))
                }
                placeholder={t(`gym.body.${field}`)}
              />
            ))}
            <label className={styles.uploadField}>
              <span>{t("gym.body.photos")}</span>
              <Input type="file" accept="image/*" multiple onChange={handlePhotoChange} />
            </label>
            <div className={styles.formActions}>
              <Button onClick={handleAdd}>{t("gym.body.add")}</Button>
            </div>
          </div>

          {photos.length > 0 ? (
            <div className={styles.photoGrid}>
              {photos.map((photo) => (
                <div key={photo.id} className={styles.photoCard}>
                  <img src={photo.imageUrl} alt={photo.label || t("gym.body.photoAlt")} className={styles.photo} />
                  <button type="button" className={styles.photoAction} onClick={() => handleRemoveDraftPhoto(photo.id)}>
                    {t("gym.body.removePhoto")}
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </Card>

        <Card>
          <h3>{t("gym.body.summary")}</h3>
          <div className={styles.summaryGrid}>
            <div className={styles.summaryItem}>
              <span>{t("gym.body.weightEntries")}</span>
              <strong>{formatNumber(weightEntries.length)}</strong>
            </div>
            <div className={styles.summaryItem}>
              <span>{t("gym.body.measurementEntries")}</span>
              <strong>{formatNumber(measurementEntries.length)}</strong>
            </div>
            <div className={styles.summaryItem}>
              <span>{t("gym.body.photoEntries")}</span>
              <strong>{formatNumber(photoCount)}</strong>
            </div>
          </div>
        </Card>

      </section>

      <section className={styles.trendsSection}>
        <div className={styles.trendsHeader}>
          <div>
            <h2>{t("gym.body.evolution")}</h2>
            <p>{t("gym.body.evolutionSubtitle")}</p>
          </div>
          <div className={styles.rangeControls} aria-label={t("gym.body.rangeLabel")}>
            {rangePresets.map((preset) => (
              <button
                key={preset}
                type="button"
                className={preset === rangePreset ? styles.rangeButtonActive : styles.rangeButton}
                aria-pressed={preset === rangePreset}
                onClick={() => setRangePreset(preset)}
              >
                {t(`gym.body.range.${preset}`)}
              </button>
            ))}
          </div>
        </div>

        <Card>
          <div className={styles.chartHeader}>
            <div>
              <h3>{t("gym.body.weightEvolution")}</h3>
              <p>{t("gym.body.weightEvolutionSubtitle")}</p>
            </div>
            {weightSeries.length > 0 ? (
              <div className={styles.currentMetric}>
                <strong>
                  {formatNumber(weightSeries[weightSeries.length - 1].value, {
                    maximumFractionDigits: 1,
                  })}{" "}
                  {translateValue("unit", "kg")}
                </strong>
                <span>{t("gym.body.latestValue")}</span>
              </div>
            ) : null}
          </div>
          {weightSeries.length > 0 ? (
            <TimeSeriesLineChart
              ariaLabel={t("gym.body.weightChartLabel")}
              unit={translateValue("unit", "kg")}
              formatValue={(value) => formatNumber(value, { maximumFractionDigits: 1 })}
              series={[
                {
                  name: t("gym.body.weight"),
                  color: "#2563eb",
                  data: weightSeries,
                },
                {
                  name: t("gym.body.movingAverage"),
                  color: "#f97316",
                  data: movingAverageSeries,
                },
              ]}
            />
          ) : (
            <p className={styles.emptyCopy}>{t("gym.body.noWeightTrend")}</p>
          )}
        </Card>

        <div className={styles.metricCharts}>
          {measurementSeries.map(({ field, data }) => {
            const delta = calculateMetricDelta(data);
            return (
              <Card key={field}>
                <div className={styles.chartHeader}>
                  <div>
                    <h3>{t(`gym.body.${field}`)}</h3>
                    <p>{t("gym.body.measurementUnit")}</p>
                  </div>
                  {data.length > 0 ? (
                    <div className={styles.currentMetric}>
                      <strong>
                        {formatNumber(data[data.length - 1].value, { maximumFractionDigits: 1 })}{" "}
                        {translateValue("unit", "cm")}
                      </strong>
                      <span>
                        {delta == null
                          ? t("gym.body.latestValue")
                          : t("gym.body.periodDelta", {
                              value: `${delta > 0 ? "+" : ""}${formatNumber(delta, {
                                maximumFractionDigits: 1,
                              })}`,
                              unit: translateValue("unit", "cm"),
                            })}
                      </span>
                    </div>
                  ) : null}
                </div>
                {data.length > 0 ? (
                  <TimeSeriesLineChart
                    ariaLabel={t("gym.body.measurementChartLabel", {
                      metric: t(`gym.body.${field}`),
                    })}
                    unit={translateValue("unit", "cm")}
                    formatValue={(value) => formatNumber(value, { maximumFractionDigits: 1 })}
                    series={[
                      {
                        name: t(`gym.body.${field}`),
                        color: metricColors[field],
                        data,
                      },
                    ]}
                  />
                ) : (
                  <p className={styles.emptyCopy}>{t("gym.body.noMetricData")}</p>
                )}
              </Card>
            );
          })}
        </div>
      </section>

      <Card>
        <h3>{t("gym.body.entries")}</h3>
        <div className={styles.list}>
          {timeline.map((entry) => (
            <div key={entry.measurement?.id ?? entry.weight?.id ?? entry.date} className={styles.timelineCard}>
              <div className={styles.row}>
                <strong>{formatDate(entry.date, { dateStyle: "medium" })}</strong>
                {entry.weight ? (
                  <span>
                    {formatNumber(entry.weight.weight, { maximumFractionDigits: 1 })} {translateValue("unit", "kg")}
                  </span>
                ) : (
                  <span>{t("gym.body.noWeight")}</span>
                )}
              </div>

              {entry.measurement ? (
                <>
                  <div className={styles.measurementGrid}>
                    {measurementFields.map((field) =>
                      typeof entry.measurement?.[field] === "number" ? (
                        <div key={field} className={styles.measurementItem}>
                          <span>{t(`gym.body.${field}`)}</span>
                          <strong>
                            {formatNumber(entry.measurement[field] as number, { maximumFractionDigits: 1 })}{" "}
                            {translateValue("unit", "cm")}
                          </strong>
                        </div>
                      ) : null
                    )}
                  </div>

                  {(entry.measurement.photos?.length ?? 0) > 0 ? (
                    <div className={styles.photoGrid}>
                      {entry.measurement.photos?.map((photo) => (
                        <div key={photo.id} className={styles.photoCard}>
                          <img
                            src={photo.imageUrl}
                            alt={photo.label || t("gym.body.photoAlt")}
                            className={styles.photo}
                          />
                          <button
                            type="button"
                            className={styles.photoAction}
                            onClick={() => handleRemoveSavedPhoto(entry.measurement as MeasurementEntry, photo.id)}
                          >
                            {t("gym.body.removePhoto")}
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </>
              ) : (
                <p className={styles.emptyCopy}>{t("gym.body.noMeasurements")}</p>
              )}
            </div>
          ))}
        </div>
      </Card>
    </main>
  );
}
