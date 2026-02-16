import * as React from 'react'
import { TypeContext, AutoLine, EntityLine } from '@framework/Lines'
import { Tabs } from 'react-bootstrap';
import { ProgramEntity } from '../Meros.Project.Program';
import { DomainManager } from '../../Templates/Project';

export default function Program(p: { ctx: TypeContext<ProgramEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });

  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(p => p.name)} />
          <AutoLine ctx={ctx.subCtx(s => s.portfolio)} readOnly />
        </div>
        <div className="col-sm-6">
          <DomainManager ctx={ctx.subCtx(p => p.manager)} domain={ctx.value} />
          <div className="row">
            <div className="col-sm-4">
              <AutoLine ctx={ctx.subCtx(p => p.plannedStartDate)} />
            </div>
            <div className="col-sm-4">
              <AutoLine ctx={ctx.subCtx(p => p.plannedEndDate)} />
            </div>
            <div className="col-sm-4">
              {ProgramEntity.tryPropertyRoute(p => p.averageDailyRate) && <AutoLine ctx={ctx.subCtx(p => p.averageDailyRate)} />}
            </div>
          </div>
        </div>
      </div>

      <Tabs id="appTabs" >
      </Tabs>
    </div>
  );
}
