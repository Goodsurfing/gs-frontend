/** Даты поездки «01.06.2025 – 20.06.2025» (бэкенд отдаёт d.m.Y); у перенесённых поездок дат нет — null */
export function tripDates(trip: { startDate?: string | null; endDate?: string | null } | null | undefined): string | null {
    const start = trip?.startDate?.trim();
    const end = trip?.endDate?.trim();
    if (!start || !end) return null;
    return start === end ? start : `${start} – ${end}`;
}

/**
 * Подзаголовок окна отзыва — о какой поездке пишешь: «Ферма · Поездка 01.06.2025 – 20.06.2025»
 * (tripLabel — «Поездка {dates}»). Без дат поездки — null: вакансия и так в карточке окна.
 */
export function reviewTripSubtitle(name: string | null | undefined, trip: Parameters<typeof tripDates>[0], tripLabel: string): string | null {
    const dates = tripDates(trip);
    if (!dates) return null;
    const when = tripLabel.replace("{dates}", dates);
    return name?.trim() ? `${name.trim()} · ${when}` : when;
}
