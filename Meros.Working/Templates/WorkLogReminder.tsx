import * as React from 'react'
import { ValueLine, EntityLine, TypeContext, EntityStrip } from '@framework/Lines'
import { Tabs, Tab } from 'react-bootstrap';
import { WorkLogReminderChangeEntity, WorkLogReminderEntity } from '../Agile360.Working';
import { toLite } from '@framework/Signum.Entities';
import { useAPI } from '@framework/Hooks';
import * as AuthClient from '@extensions/Signum.Authorization/AuthClient'
import * as Finder from '@framework/Finder';
import { SearchControl } from '@framework/Search';

export default function WorkLogReminderChange(p: { ctx: TypeContext<WorkLogReminderEntity>, onChangeValues: () => void }) {
  const ctx = p.ctx.subCtx({ labelColumns: 3, formGroupStyle: "Basic" });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(a => a.user)} />
          <ValueLine ctx={ctx.subCtx(a => a.reminderLevel)} />
          <ValueLine ctx={ctx.subCtx(a => a.startDate)} />
        </div>
        <div className="col-sm-6">
          <ValueLine ctx={ctx.subCtx(a => a.minimumContractPercantage)} />
          <ValueLine ctx={ctx.subCtx(a => a.checkDistance)} />
        </div>
      </div>

      {(!ctx.value.isNew) &&
      <>
      <hr />

      <div className="row">
        <div className="col-sm-12">
            <SearchControl
              deps={[ctx.value]}
              findOptions={{
                queryName: WorkLogReminderChangeEntity,
                filterOptions: [
                  { token: WorkLogReminderChangeEntity.token(wlrce => wlrce.configuration), value: toLite(ctx.value) },
                ],
                orderOptions: [
                  { token: WorkLogReminderChangeEntity.token(wlrce => wlrce.previousStartDate), orderType: "Ascending" },
                ],
                columnOptionsMode: "Remove",
                columnOptions: [
                  { token: WorkLogReminderChangeEntity.token(wlrce => wlrce.id) },
                  { token: WorkLogReminderChangeEntity.token(wlrce => wlrce.configuration) },
                ],
              }}
            />
        </div>
        </div>
      </>
      }
    </div>
  );
}
