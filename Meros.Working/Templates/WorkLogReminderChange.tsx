import * as React from 'react'
import { ValueLine, EntityLine, TypeContext } from '@framework/Lines'
import { Tabs, Tab } from 'react-bootstrap';
import { WorkLogReminderChangeEntity, WorkLogReminderEntity } from '../../Working/Agile360.Working';
import { toLite } from '@framework/Signum.Entities';
import { useAPI } from '@framework/Hooks';
import * as AuthClient from '@extensions/Signum.Authorization/AuthClient'
import * as Finder from '@framework/Finder';

export default function WorkLogReminderChange(p: { ctx: TypeContext<WorkLogReminderChangeEntity>, onChangeValues: () => void }) {
  const ctx = p.ctx.subCtx({ labelColumns: 3, formGroupStyle: "Basic" });


  //only if ctx is new
  //useeffect

  //var changeConfig = useAPI(() => {
  //  return Finder.fetchEntities({
  //    queryName: WorkLogReminderEntity,
  //    filterOptions: [
  //      { token: WorkLogReminderEntity.token(e => e.user), value: toLite(AuthClient.currentUser()) },
  //    ],
  //  }).then(r => {
  //    ctx.value.configuration = toLite(r.first());
  //    ctx.value.previousStartDate = r.first().startDate;
  //  });
  //}, []);

  return (
    <div>
      <div className="row">
        <div className="col-sm-12">
          <EntityLine ctx={ctx.subCtx(a => a.configuration)} readOnly />
        </div>
      </div>
      <div className="row">
        <div className="col-sm-6">
          <ValueLine ctx={ctx.subCtx(a => a.previousStartDate)} readOnly />
        </div>
        <div className="col-sm-6">
          <ValueLine ctx={ctx.subCtx(a => a.newStartDate)} />
        </div>
      </div>
      <hr />

      <div className="row">
        <div className="col-sm-12">
          <ValueLine ctx={ctx.subCtx(a => a.comment)} />
        </div>
      </div>
    </div>
  );
}
