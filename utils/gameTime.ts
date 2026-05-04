import { normalizeCanonicalGameTime, 结构化时间转标准串 } from '../hooks/useGame/timeUtils';

/**
 * 解析标准格式的游戏时间字符串（YYYY:MM:DD:HH:MM）为结构化对象。
 * 要求月、日、时、分均为严格 2 位数字。
 */
export const parseCanonicalGameTime = (raw?: string): { year: number; month: number; day: number; hour: number; minute: number } | null => {
    if (typeof raw !== 'string') return null;
    const match = raw.trim().match(/^(\d{1,6}):(\d{2}):(\d{2}):(\d{2}):(\d{2})$/);
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const hour = Number(match[4]);
    const minute = Number(match[5]);
    if (![year, month, day, hour, minute].every(Number.isFinite)) return null;
    return { year, month, day, hour, minute };
};

/**
 * 将结构化时间对象转为游戏内分钟累计值，用于时间差计算。
 */
export const toGameMinuteValue = (time: { year: number; month: number; day: number; hour: number; minute: number } | null): number | null => {
    if (!time) return null;
    return (((time.year * 12 + time.month) * 31 + time.day) * 24 + time.hour) * 60 + time.minute;
};

/**
 * 将任意时间值转为标准格式的游戏时间字符串（YYYY:MM:DD:HH:MM）。
 * 支持结构化对象、标准格式字符串、显示格式字符串。
 */
export const toCanonicalGameTimestamp = (value: unknown): string | null => {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
        return 结构化时间转标准串(value);
    }
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    if (!trimmed) return null;

    // 优先使用 parseCanonicalGameTime 解析严格标准格式
    const parsed = parseCanonicalGameTime(trimmed);
    if (parsed) {
        if (
            parsed.month < 1 || parsed.month > 12 ||
            parsed.day < 1 || parsed.day > 31 ||
            parsed.hour < 0 || parsed.hour > 23 ||
            parsed.minute < 0 || parsed.minute > 59
        ) {
            return null;
        }
        const pad2 = (n: number) => Math.trunc(n).toString().padStart(2, '0');
        return `${parsed.year}:${pad2(parsed.month)}:${pad2(parsed.day)}:${pad2(parsed.hour)}:${pad2(parsed.minute)}`;
    }

    // 回退到 normalizeCanonicalGameTime 处理非严格格式
    const direct = normalizeCanonicalGameTime(trimmed);
    if (direct) return direct;

    // 尝试解析显示格式：YYYY年MM月DD日 HH:MM 或 YYYY-MM-DD HH:MM
    const match = trimmed.match(/^(\d{1,6})[-/年](\d{1,2})[-/月](\d{1,2})(?:日)?(?:\s+|[T])?(\d{1,2})[:：时](\d{1,2})/);
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const hour = Number(match[4]);
    const minute = Number(match[5]);
    if (
        !Number.isFinite(year) ||
        month < 1 || month > 12 ||
        day < 1 || day > 31 ||
        hour < 0 || hour > 23 ||
        minute < 0 || minute > 59
    ) {
        return null;
    }
    const pad2 = (n: number) => Math.trunc(n).toString().padStart(2, '0');
    return `${Math.trunc(year)}:${pad2(month)}:${pad2(day)}:${pad2(hour)}:${pad2(minute)}`;
};

/**
 * 将时间值转为游戏内分钟累计值（数值型），用于排序或比较。
 */
export const parseGameTimestampToNumber = (timeValue: unknown): number => {
    const canonical = toCanonicalGameTimestamp(timeValue);
    if (!canonical) return 0;
    const m = canonical.match(/^(\d{1,6}):(\d{2}):(\d{2}):(\d{2}):(\d{2})$/);
    if (!m) return 0;
    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);
    const hour = Number(m[4]);
    const minute = Number(m[5]);
    return (((year * 12 + month) * 31 + day) * 24 + hour) * 60 + minute;
};

/**
 * 将时间值格式化为可读的显示字符串。
 */
export const formatGameTimestampForDisplay = (timeValue: unknown): string => {
    const canonical = toCanonicalGameTimestamp(timeValue);
    if (!canonical) return '未知时间';
    const m = canonical.match(/^(\d{1,6}):(\d{2}):(\d{2}):(\d{2}):(\d{2})$/);
    if (!m) return '未知时间';
    return `${m[1]}年${m[2]}月${m[3]}日 ${m[4]}:${m[5]}`;
};
