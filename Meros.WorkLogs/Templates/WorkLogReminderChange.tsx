import * as React from 'react'
import { AutoLine, EntityLine, TypeContext } from '@framework/Lines'
import { WorkLogReminderChangeEntity } from '../Meros.WorkLogs';

export default function WorkLogReminderChange(p: { ctx: TypeContext<WorkLogReminderChangeEntity>, onChangeValues: () => void }): React.JSX.Element {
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
          <AutoLine ctx={ctx.subCtx(a => a.previousStartDate)} readOnly />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.newStartDate)} />
        </div>
      </div>
      <hr />

      <div className="row">
        <div className="col-sm-12">
          <AutoLine ctx={ctx.subCtx(a => a.comment)} />
        </div>
      </div>
    </div>
  );
}
