import * as React from 'react'
import { TypeContext, AutoLine } from '@framework/Lines'
import { Tabs } from 'react-bootstrap';
import { ProgramEntity } from '../Meros.Project';

export default function Program(p: { ctx: TypeContext<ProgramEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(p => p.name)} />
          <AutoLine ctx={ctx.subCtx(p => p.averageDailyRate)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.portfolio)} readOnly />
        </div>
      </div>
      <Tabs id="appTabs" >
      </Tabs>
    </div>
  );
}
