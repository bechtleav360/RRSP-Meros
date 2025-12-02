import { TypeContext } from "@framework/TypeContext";
import { TaskEntity } from "../../Meros.Tasks/Meros.Tasks";
import { useForceUpdate } from "@framework/Hooks";
import { TaskWorkLogMixin, WorkLogEntity } from "../Meros.WorkLogs";
import { CheckboxLine, EntityDetail, EntityStrip, NumberLine } from "@framework/Lines";
import { getMixin } from "@framework/Signum.Entities";
import { SearchValueLine } from "@framework/Search";
import { ProjectMessage, ProjectTab } from "../../Meros.Project/Meros.Project";
import { CurrentBillableRulePickUser } from "../WorkLogsClient";
import { Finder } from "../../../Framework/Signum/React/Finder";
import { BillingRuleEntity } from "../Scripts/Meros.WorkLogs.Scripts";

export default function TaskWorklog(p: { ctx: TypeContext<TaskEntity> }): React.ReactElement {

  const forceUpdate = useForceUpdate();
  const ctx = p.ctx;

  return (
    <div>
      <EntityDetail ctx={ctx.subCtx(TaskWorkLogMixin).subCtx(t => t.budget)} avoidFieldSet="h5"
        getComponent={ectx => <div>
          <NumberLine ctx={ectx.subCtx(i => i.hours)} helpText={<CheckboxLine ctx={ectx.subCtx(i => i.limitWorkLogsToBudget)} inlineCheckbox />} />
        </div>}
      />

      <CheckboxLine ctx={ctx.subCtx(TaskWorkLogMixin).subCtx(t => t.onlyAllowedUsers)}
        inlineCheckbox
        onChange={e => {
          var m = getMixin(ctx.value, TaskWorkLogMixin);
          if (!m.onlyAllowedUsers) {
            m.allowedUsers.clear();
          }
          forceUpdate();
        }}
        helpText={getMixin(ctx.value, TaskWorkLogMixin).onlyAllowedUsers && <EntityStrip vertical ctx={ctx.subCtx(TaskWorkLogMixin).subCtx(t => t.allowedUsers)} />} />

      {Finder.isFindable(BillingRuleEntity.typeName, false, ctx.value.domain) && <>
        <hr />
        <div className="lead">{ProjectTab.niceToString("Billing")}</div>
        <CurrentBillableRulePickUser ctx={ctx} task={ctx.value} refreshCount={ctx.frame?.refreshCount} setRefreshCount={() => ctx.parent.frame?.entityComponent?.forceUpdate()} />
      </>}

      <SearchValueLine ctx={ctx} create
        findOptions={{
          queryName: WorkLogEntity,
          includeDefaultFilters: false,
          filterOptions: [
            { token: WorkLogEntity.token(a => a.task), value: ctx.value, frozen: true },
            { token: WorkLogEntity.token(a => a.entity).expression("IsExtension"), value: false, frozen: true }
          ]
        }}
        valueToken={WorkLogEntity.token(a => a.duration).sum()}
        label={() => WorkLogEntity.nicePluralName()} />
    </div>
  );
}
