import { SEVERITY_ORDER } from '../types';
import { ArchitectureReport, HistoryEntry, Metric, Registry, CheckResult } from '../types';

// ---------------------------------------------------------------------------
// HTML generation helpers
// ---------------------------------------------------------------------------
export function esc(s: string): string {
    return s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

export function scoreClass(score: number): string {
    if (score >= 90) return 'pass';
    if (score >= 70) return 'warn';
    return 'fail';
}

function trendIcon(trend?: string): string {
    if (trend === 'up') return '↑';
    if (trend === 'down') return '↓';
    return '→';
}

function trendClass(trend?: string): string {
    if (trend === 'up') return 'trend-up';
    if (trend === 'down') return 'trend-down';
    return 'trend-stable';
}

export function renderSeverityPills(summary: ArchitectureReport['summary']): string {
    const items = [
        { label: 'Critical', count: summary.critical, cls: 'critical', icon: '❌' },
        { label: 'High', count: summary.high, cls: 'high', icon: '⚠' },
        { label: 'Medium', count: summary.medium, cls: 'medium', icon: 'ℹ' },
        { label: 'Low', count: summary.low, cls: 'low', icon: '·' },
    ];
    return `<div class="sev-grid">
        ${items.map((i) => `<div class="sev-pill ${i.cls}">${i.icon} ${i.count} ${i.label}</div>`).join('')}
    </div>`;
}

export function renderChecks(results: CheckResult[]): string {
    return results
        .map((r) => {
            const icon = r.passed ? '✓' : '✗';
            const style = r.passed ? 'color:var(--green)' : 'color:var(--red)';
            const violations = r.violations.slice(0, 5)
                .map((v) => `<div class="violation-item">${esc(v.message)}${v.file ? ` <span style="color:var(--accent)">${esc(v.file)}${v.line ? ':' + v.line : ''}</span>` : ''}</div>`)
                .join('');
            const more = r.violations.length > 5
                ? `<div class="violation-item" style="color:var(--muted)">… and ${r.violations.length - 5} more</div>`
                : '';
            return `<div class="check-row">
                <div class="check-icon" style="${style}">${icon}</div>
                <div class="check-body">
                    <div class="check-name">${esc(r.name)}</div>
                    ${!r.passed ? `<div class="check-violations">${violations}${more}</div>` : ''}
                </div>
            </div>`;
        })
        .join('');
}

export function renderRegistry(registry: Registry): string {
    const domains = Object.entries(registry);
    if (domains.length === 0) {
        return '<div class="empty">No domains registered yet.</div>';
    }
    const rows = domains
        .map(([id, e]) => {
            const refBadge = e.reference ? `<span class="tag ref" title="Reference implementation">ref</span> ` : '';
            const stabTag = `<span class="tag ${e.stability}">${e.stability}</span>`;
            return `<tr>
                <td><strong>${esc(id)}</strong> ${refBadge}</td>
                <td>${esc(e.owner)}</td>
                <td>${stabTag}</td>
                <td>${e.ports}</td>
                <td>${e.adapters}</td>
                <td>${e.entities}</td>
                <td>${e.services}</td>
                <td>${e.policies}</td>
            </tr>`;
        })
        .join('');
    return `<table>
        <thead><tr>
            <th>Domain</th><th>Owner</th><th>Stability</th>
            <th>Ports</th><th>Adapters</th><th>Entities</th>
            <th>Services</th><th>Policies</th>
        </tr></thead>
        <tbody>${rows}</tbody>
    </table>`;
}

export function renderMigrationProgress(registry: Registry): string {
    const domains = Object.entries(registry);
    if (domains.length === 0) return '<div class="empty">No domains found.</div>';
    return domains
        .map(([id, e]) => {
            const score = Math.min(
                100,
                Math.round(
                    ((e.ports > 0 ? 25 : 0) +
                        (e.adapters > 0 ? 25 : 0) +
                        (e.stability === 'stable' ? 25 : 0) +
                        (e.reference ? 25 : 0))
                )
            );
            const cls = score === 100 ? 'complete' : score > 0 ? 'partial' : 'none';
            return `<div class="progress-item">
                <div class="progress-label">
                    <span>${esc(id)}</span>
                    <span style="color:var(--muted)">${score}%</span>
                </div>
                <div class="progress-bar-track">
                    <div class="progress-bar-fill ${cls}" style="width:${score}%"></div>
                </div>
            </div>`;
        })
        .join('');
}

export function renderMetrics(metrics: Metric[]): string {
    return metrics
        .map((m) => {
            const trendHtml = m.trend
                ? `<div class="metric-trend ${trendClass(m.trend)}">${trendIcon(m.trend)} ${m.trend}</div>`
                : '';
            const valueColor =
                m.severity === 'critical' ? 'var(--red)'
                : m.severity === 'high' ? 'var(--orange)'
                : m.severity === 'medium' ? 'var(--yellow)'
                : 'var(--text)';
            return `<div class="metric-card">
                <div class="metric-value" style="color:${valueColor}">${esc(String(m.value))}</div>
                <div class="metric-name">${esc(m.name)}</div>
                ${trendHtml}
            </div>`;
        })
        .join('');
}

export function renderTopViolations(results: CheckResult[]): string {
    const all = results
        .flatMap((r) => r.violations)
        .sort((a, b) => {
            return SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
        })
        .slice(0, 10);

    if (all.length === 0) {
        return '<div class="empty">✓ No violations detected</div>';
    }

    return all
        .map((v, i) => {
            const loc = v.file
                ? `<div class="viol-loc">${esc(v.file)}${v.line ? ':' + v.line : ''}</div>`
                : '';
            return `<div class="violation-row">
                <div class="viol-num">${i + 1}</div>
                <div>
                    <div class="viol-msg color-${v.severity}">${esc(v.message)}</div>
                    ${loc}
                </div>
            </div>`;
        })
        .join('');
}

export function renderTrendChart(history: HistoryEntry[]): string {
    if (history.length === 0) {
        return '<div class="empty">No history yet. Run again tomorrow to see trends.</div>';
    }

    const maxScore = Math.max(...history.map((h) => h.score), 100);
    const recent = history.slice(-14);
    const bars = recent
        .map((h, i) => {
            const pct = Math.round((h.score / maxScore) * 100);
            const isCurrent = i === recent.length - 1;
            const title = `${h.date}: ${h.score}/100 (${h.violations} violations)`;
            return `<div class="trend-bar${isCurrent ? ' current' : ''}" style="height:${pct}%" title="${esc(title)}"></div>`;
        })
        .join('');
    const labels = recent
        .map((h) => `<div class="trend-label">${h.date.slice(5)}</div>`)
        .join('');

    return `<div class="trend-chart">${bars}</div>
    <div class="trend-labels">${labels}</div>`;
}
