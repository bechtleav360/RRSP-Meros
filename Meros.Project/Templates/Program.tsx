import * as React from 'react'
import { TypeContext, AutoLine, EntityLine } from '@framework/Lines'
import { Tabs } from 'react-bootstrap';
import { ProgramEntity } from '../Meros.Project';

export default function Program(p: { ctx: TypeContext<ProgramEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(p => p.name)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.portfolio)} readOnly />
        </div>
      </div>
      <div className="row mb-2">
        <div className="col-sm-3">
          <EntityLine ctx={ctx.subCtx(p => p.manager)} />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(p => p.plannedStartDate)} />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(p => p.plannedEndDate)} />
        </div>
        <div className="col-sm-3">
          {ProgramEntity.tryPropertyRoute(p => p.averageDailyRate) && <AutoLine ctx={ctx.subCtx(p => p.averageDailyRate)} />}
        </div>
      </div>
      <Tabs id="appTabs" >
      </Tabs>
    </div>
  );
}
