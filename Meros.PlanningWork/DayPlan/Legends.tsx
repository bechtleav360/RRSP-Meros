import * as React from 'react';
import { getToString, Lite, liteKey } from '@framework/Signum.Entities';
import { LinkButton } from '@framework/Basics/LinkButton';
import { OrderPositionType } from '../../Meros.Project/Orders/Meros.Project.Orders';
import { getOrderPositionTypeToColor } from '../../Meros.WorkLogs/WorkLogsClient';
import { IDomainEntity } from '../../Meros.Project/Meros.Project';
import { Options } from './UserPlanningPage';
import { toNumberFormat } from '@framework/Reflection';
import { UserPlanMessage, WorkLoadMessage } from './Meros.PlanningWork.DayPlan';

export interface DomainWithHours {
  domain: Lite<IDomainEntity>;
  totalHours: number;
}

export function DomainLegend(p: { 
  domains?: DomainWithHours[];
  maxVisible?: number;
}): React.JSX.Element {
  const [showAll, setShowAll] = React.useState(false);
  const maxVisible = p.maxVisible ?? 12;

  const hoursFormat = toNumberFormat("0.##");

  // Sort domains by color index, then filter by top N with most hours (only if domains provided)
  const sortedDomains = React.useMemo(() => {
    if (!p.domains) return null;

    const domainsWithColorIndex = p.domains
      .map(d => ({
        ...d,
        colorIndex: Options.getDomainColorIndex(d.domain)
      }))
      .orderBy(d => d.colorIndex);

    // Get top N by hours
    const topN = domainsWithColorIndex
      .orderByDescending(d => d.totalHours)
      .slice(0, maxVisible)
      .orderBy(d => d.colorIndex);

    return {
      visible: topN,
      hasMore: domainsWithColorIndex.length > maxVisible,
      all: domainsWithColorIndex
    };
  }, [p.domains, maxVisible]);

  const displayDomains = sortedDomains && (showAll ? sortedDomains.all : sortedDomains.visible);

  // Constant legend items (always shown)
  const constantItems = [
    { label: UserPlanMessage.WeekendsAndHolidays.niceToString(), background: Options.weekendOrHolidayColor },
    { label: UserPlanMessage.Absence.niceToString(), background: Options.absenceColor },
    { label: UserPlanMessage.OpenForWork.niceToString(), background: Options.openForWorkColor },
  ];

  // Get OrderPositionTypes if no domains provided
  const orderTypes = !p.domains ? OrderPositionType.values() : null;

  return (
    <div className="mt-3 mb-2 p-2 border rounded bg-tertiary">
      <div className="d-flex align-items-center gap-3 flex-wrap mb-2">
        <strong>{WorkLoadMessage.Legend.niceToString()}</strong>

        {/* Constant items - inline with legend label */}
        {constantItems.map((item, idx) => (
          <div 
            key={`constant-${idx}`}
            className="d-flex align-items-center gap-2"
          >
            <div 
              style={{ 
                width: '20px', 
                height: '20px', 
                background: item.background,
                border: '1px solid #dee2e6',
                borderRadius: '3px',
                flexShrink: 0
              }} 
            />
            <span>{item.label}</span>
          </div>
        ))}

        {sortedDomains?.hasMore && (
          <LinkButton 
            title={undefined}
            onClick={() => setShowAll(!showAll)}
            className="ms-auto"
          >
            {showAll ? WorkLoadMessage.ShowLess.niceToString() : WorkLoadMessage.ViewAll0.niceToString(sortedDomains.all.length)}
          </LinkButton>
        )}
      </div>

      {/* Domain items - 3 column layout */}
      {displayDomains && (
        <div style={{ columnCount: 4, columnGap: '2rem' }}>
          {displayDomains.map(item => {
            const color = Options.getDomainColor(item.domain);
            return (
              <div 
                key={liteKey(item.domain)} 
                className="d-flex align-items-center gap-2 mb-2"
                style={{ breakInside: 'avoid', minWidth: 0 }}
              >
                <div 
                  style={{ 
                    width: '20px', 
                    height: '20px', 
                    backgroundColor: color,
                    border: '1px solid #dee2e6',
                    borderRadius: '3px',
                    flexShrink: 0
                  }} 
                />
                <span 
                  style={{ 
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    minWidth: 0
                  }}
                  title={getToString(item.domain)}
                >
                  {getToString(item.domain)}
                </span>
                <span className="text-muted" style={{ flexShrink: 0, whiteSpace: 'nowrap', marginLeft: 'auto' }}>
                  {hoursFormat.format(item.totalHours)}h
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* OrderPositionType items - inline layout */}
      {orderTypes && (
        <div className="d-flex align-items-center gap-3 flex-wrap">
          {orderTypes.map(type => {
            const color = getOrderPositionTypeToColor(type);
            return (
              <div 
                key={type}
                className="d-flex align-items-center gap-2"
              >
                <div 
                  style={{ 
                    width: '20px', 
                    height: '20px', 
                    backgroundColor: color,
                    border: '1px solid #dee2e6',
                    borderRadius: '3px',
                    flexShrink: 0
                  }} 
                />
                <span>{OrderPositionType.niceToString(type)}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
