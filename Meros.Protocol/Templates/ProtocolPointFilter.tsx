import * as React from 'react';
import { DateTime } from 'luxon';
import { TypeContext, AutoLine, CheckboxLine } from '@framework/Lines'
import { SearchValue, FilterOption, ISimpleFilterBuilder, FilterOptionParsed, extractFilter, SearchControlLoaded } from '@framework/Search'
import { Finder } from '@framework/Finder';
import { toLite } from '@framework/Signum.Entities';
import { classes } from '@framework/Globals';
import { FilterConditionOption } from '@framework/FindOptions';
import { ProtocolPointFilterModel, ProtocolPointDeadlineRange, ProtocolPointEntity } from '../Meros.Protocol';
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient';
import { MemberEntity } from '../../Meros.Project/Meros.Project';

interface ProtocolPointFilterProps {
  scl: SearchControlLoaded;
  ctx: TypeContext<ProtocolPointFilterModel>;
  onChange: () => void;
}

export default class ProtocolPointFilter extends React.Component<ProtocolPointFilterProps, {refreshKey: number}> implements ISimpleFilterBuilder {

  constructor(p: ProtocolPointFilterProps) {
    super(p);
    this.state = { refreshKey : 0 }
  }

  onDataChanged(): void {
    this.setState({ refreshKey: this.state.refreshKey + 1 })
  }

  getFilters(): FilterOption[] {
    const model = this.props.ctx.value;
    return this.getAllFilters(model.range);
  }

  getAllFilters(status: ProtocolPointDeadlineRange): FilterOption[] {
    var f = this.getResponsibleFilters();
    if (f)
      return [...this.getDeadlineFilter(status), ...this.props.ctx.value.extraFilterOptions, f]
    return [...this.getDeadlineFilter(status), ...this.props.ctx.value.extraFilterOptions];
  }

  getResponsibleFilters(): FilterOption | undefined {
    if (!this.props.ctx.value.onlyMyTask && !this.props.ctx.value.onlyAllParticipantsTask)
      return undefined;
    var f: FilterOption = {
      groupOperation: 'Or',
      filters:[]
    };

    if (this.props.ctx.value.onlyMyTask)
      f.filters.push({ token: ProtocolPointEntity.token(pp => pp.responsible).cast(MemberEntity).append(pm => pm.user), value: toLite(AuthClient.currentUser()) });
    if (this.props.ctx.value.onlyAllParticipantsTask)
      f.filters.push({ token: ProtocolPointEntity.token(pp => pp.entity.isAll), value: true });
    return f;
  }

  getDeadlineFilter(status: ProtocolPointDeadlineRange): FilterConditionOption[] {
    const today = DateTime.now().startOf("day");

    if (status == "Overdue")
      return [
        { token: ProtocolPointEntity.token(a => a.deadline), operation: "LessThan", value: today.toISODate()! }
      ];
    else if (status == "Today")
      return [
        { token: ProtocolPointEntity.token(a => a.deadline), operation: "EqualTo", value: today.toISODate()! }
      ];
    else if (status == "NextDays")
      return [
        { token: ProtocolPointEntity.token(a => a.deadline), operation: "GreaterThan", value: today.toISODate()! },
        { token: ProtocolPointEntity.token(a => a.deadline), operation: "LessThanOrEqual", value: today.plus({ day: 7 }).toISODate()! },
      ];
    else if (status == "NextWeeks")
      return [
        { token: ProtocolPointEntity.token(a => a.deadline), operation: "GreaterThan", value: today.plus({ day: 7 }) },
        { token: ProtocolPointEntity.token(a => a.deadline), operation: "LessThanOrEqual", value: today.plus({ day: 21 }).toISODate()! },
      ];
    else if (status == "Unscheduler")
      return [
        { token: ProtocolPointEntity.token(a => a.deadline), operation: "EqualTo", value: null },
      ];
    else
      throw new Error("Unexpected status");
  }

  static extract(fos: FilterOptionParsed[]): ProtocolPointFilterModel | null {
    const filters = fos.clone();

    var statusFilter = extractFilter(filters, ProtocolPointEntity.token(f => f.deadline), op => op == "EqualTo");

    if (statusFilter == null || statusFilter.value != DateTime.now().startOf("day").toISODate()!)
      return null;

    return ProtocolPointFilterModel.New({
      extraFilterOptions: Finder.toFilterOptions(filters),
      range: "Today",
    });
  }

  changeRange(range: ProtocolPointDeadlineRange): void {
    this.props.ctx.value.range = range;
    this.props.onChange();
    this.forceUpdate();
  }

  renderDeadlineRangeCard(range: ProtocolPointDeadlineRange): React.JSX.Element {
    var m = this.props.ctx.value;

    return (
      <div className="my-4 px-3" style={{ width: "260px" }} key={range}>
        <SearchValue
          deps={[this.state.refreshKey]}
          findOptions={{ queryName: ProtocolPointEntity, filterOptions: this.getAllFilters(range) }}
          onRender={count => <div
            aria-label={ProtocolPointDeadlineRange.niceToString(range)}
            tabIndex={0}
            role="button"
            className={classes("card btn btn-tertiary", range == "Overdue" && count > 0 && "border-danger text-danger",   m.range == range && "active")}
            style={{ width: "100%", textAlign: "center" }}
            onClick={() => this.changeRange(range)}>
            <div className="card-body">
              <h5 className="card-title">
                {ProtocolPointDeadlineRange.niceToString(range)}
                <br />
                <span tabIndex={0} className={classes("badge mt-2", count ? (range == "Overdue" ? "bg-danger" : "bg-secondary") : "text-dark")} style={{ color: "var(--bs-body-color) !important" }}>{count}</span>
              </h5>
            </div>
          </div>
          }
        />
      </div>
    );
  }

  render(): React.JSX.Element {
    var ctx = this.props.ctx;
    return (
      <div className="row">
        {ProtocolPointDeadlineRange.values().map(v => this.renderDeadlineRangeCard(v))}
        <div className="my-4 px-3" style={{ width: "260px" }} >
          <CheckboxLine ctx={ctx.subCtx(f => f.onlyMyTask)} inlineCheckbox onChange={() => {
            this.props.onChange();
            this.forceUpdate();
          }} />
          <CheckboxLine ctx={ctx.subCtx(f => f.onlyAllParticipantsTask)} inlineCheckbox onChange={() => {
              this.props.onChange();
            this.forceUpdate();
          }} />
        </div>
      </div>
    );
  }
}


