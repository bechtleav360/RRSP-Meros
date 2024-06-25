import * as React from 'react';
import { DateTime } from 'luxon';
import { TypeContext, AutoLine, CheckboxLine, EntityCombo } from '@framework/Lines'
import { SearchValue, FilterOption, ISimpleFilterBuilder, FilterOptionParsed, extractFilter, SearchControlLoaded } from '@framework/Search'
import { Finder } from '@framework/Finder';
import { Lite, toLite } from '@framework/Signum.Entities';
import { classes } from '@framework/Globals';
import { FilterConditionOption } from '@framework/FindOptions';
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient';
import { TaskFilterModel } from '../Meros.Planning.Sprint';
import { ColumnEntity, TaskEntity } from '../../../Meros.Tasks/Meros.Tasks';
import { ProjectEntity } from '../../../Meros.Project/Meros.Project';

interface TaskFilterProps {
  scl: SearchControlLoaded;
  ctx: TypeContext<TaskFilterModel>;
  onChange: () => void;
}

export default class TaskFilter extends React.Component<TaskFilterProps, { refreshKey: number }> implements ISimpleFilterBuilder {

  constructor(p: TaskFilterProps) {
    super(p);
    this.state = { refreshKey: 0 }
  }

  onDataChanged() {
    this.setState({ refreshKey: this.state.refreshKey + 1 })
  }

  getFilters(): FilterOption[] {
    const model = this.props.ctx.value;
    return this.getAllFilters();
  }

  getAllFilters(): FilterOption[] {
    return [...this.props.ctx.value.extraFilterOptions, this.getColumnFilter(), this.getSearchFilter()].notNull();
  }

  getColumnFilter(): FilterOption | undefined {
    var column = this.props.ctx.value.column;
    if (!column)
      return undefined;
    var f: FilterOption = { token: TaskEntity.token(t => t.column), value: column };
    return f;
  }

  getSearchFilter(): FilterOption | undefined {
    var search = this.props.ctx.value.search;
    if (!search)
      return undefined;
    var f: FilterOption = {
      groupOperation: 'Or',
      filters: [
        { token: TaskEntity.token(t => t.title), operation: 'Contains', value: search },
        { token: 'TaskCode', operation: 'Contains', value: search },
      ]
    };
    return f;
  }

  static extract(fos: FilterOptionParsed[], project: Lite<ProjectEntity>) {
    const filters = fos.clone();

    var columnFilter = extractFilter(filters, TaskEntity.token(f => f.column), op => op == "EqualTo");
    return TaskFilterModel.New({
      extraFilterOptions: Finder.toFilterOptions(filters),
      project: project,
      column: columnFilter?.value
    });
  }

  render() {
    var ctx = this.props.ctx.subCtx({ formGroupStyle: 'Basic' });

    return (

      <div className="row">
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(m => m.search)} onChange={() => {
            this.props.onChange();
            this.forceUpdate();
          }} />
        </div>
        <div className="col-sm-3">
          <EntityCombo ctx={ctx.subCtx(f => f.column)}
            findOptions={{
              queryName: ColumnEntity,
              filterOptions: [{ token: ColumnEntity.token(c => c.project), value: ctx.value.project, frozen: true }]
            }}
            onChange={() => {
              this.props.onChange();
              this.forceUpdate();
            }} />
        </div>
      </div>
    );
  }
}


