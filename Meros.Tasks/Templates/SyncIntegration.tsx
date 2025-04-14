import * as React from 'react'
import { DateTime } from 'luxon'
import { AccessTokenTask, ProjectSynchronizationType, ProjectWorkingOperation, SynchronizationEntity, SyncIntegrationEmbedded } from '../Meros.Tasks'
import { TypeContext, AutoLine } from '@framework/Lines'
import { SearchValueLine } from '@framework/Search'
import { Finder } from '@framework/Finder'
import { useForceUpdate } from '@framework/Hooks';
import { EntityOperations, OperationButton } from '@framework/Operations/EntityOperations';
import { Navigator } from '@framework/Navigator';
import { Operations, EntityOperationContext } from '@framework/Operations';
import { classes } from '@framework/Globals'
import { AccessTokenEntity, ProjectEntity } from '../../Meros.Project/Meros.Project'

export default function SyncIntegration(p: { ctx: TypeContext<SyncIntegrationEmbedded>, refreshCount: number, onRefresh: () => void; onForceUpdate : ()=> void }): React.JSX.Element {

  const forceUpdate = useForceUpdate();
  var proj = p.ctx.findParent(ProjectEntity);

  var ctx = p.ctx;
  var isGitLab = ctx.value.synchronizationType == ProjectSynchronizationType.value('GITLAB');
  return (
    <div>
      <AutoLine ctx={ctx.subCtx(b => b.synchronizationType)} onChange={() => { ctx.value.modified = true; forceUpdate(); p.onForceUpdate(); }} />
      <AutoLine ctx={ctx.subCtx(b => b.url)} helpText={ctx.value.synchronizationType && `example: ${(ctx.value.synchronizationType == "JIRA" ? "https://start.atlassian.com/" : "https://dev.azure.com/av360")}`} />
      <AutoLine ctx={ctx.subCtx(b => b.projectName)} helpText={`example: ${proj.name}`} />
      {isGitLab && <div>
        <AutoLine ctx={ctx.subCtx(b => b.groupId)} mandatory={isGitLab} />
        <AutoLine ctx={ctx.subCtx(b => b.epicInternalId)} mandatory={isGitLab} />
      </div>}

      <SearchValueLine ctx={ctx} findOptions={{
        queryName: AccessTokenEntity, filterOptions:
          [
            {
              groupOperation: "Or",
              filters: [
                { token: AccessTokenEntity.token(a => a.project), value: null },
                { token: AccessTokenEntity.token(a => a.project), value: proj },
              ]
            },
            {
              token: AccessTokenEntity.token(a => a.accessTokenType),
              operation: "EqualTo",
              value: ctx.value.synchronizationType == "JIRA" ? AccessTokenTask.JIRA :
                ctx.value.synchronizationType == "TFS" ? AccessTokenTask.TFS : ctx.value.synchronizationType == "GITLAB" ? AccessTokenTask.GitLab : null
            }
          ],
      }} />
      <FullProject ctx={ctx} onRefresh={p.onRefresh} refreshCount={p.refreshCount} />
    </div>
  );
}


function FullProject(p: { ctx: TypeContext<SyncIntegrationEmbedded>, onRefresh: () => void; refreshCount : number}) {

  const projCtx = p.ctx.findParentCtx(ProjectEntity);
  return (
    <>
      <SearchValueLine ctx={p.ctx} deps={[p.refreshCount]}
        findOptions={{ queryName: SynchronizationEntity, filterOptions: [{ token: SynchronizationEntity.token(a => a.project), value: projCtx.value }]}}
        extraButtons={sc => <LastLabel project={projCtx.value} refreshCount={p.refreshCount} />}
      />
      <OperationButton eoc={EntityOperationContext.fromTypeContext(projCtx, ProjectWorkingOperation.Sync)}
        onOperationClick={eoc => {
          eoc.onConstructFromSuccess = (pack => {
            Operations.notifySuccess();
            return Navigator.view(pack!)
              .then(() => p.onRefresh());
          });
          return eoc.click();
        }}
      />
    </>
  );
}

function LastLabel(p : { project: ProjectEntity, refreshCount: number}) {
  const resultTable = Finder.useQuery({
    queryName: SynchronizationEntity,
    columnOptionsMode: "ReplaceAll",
    columnOptions: [{ token: SynchronizationEntity.token(a => a.maxDate).max() }],
    filterOptions: [{ token: SynchronizationEntity.token(a => a.project), value: p.project}],
    groupResults: true,
  }, [p.refreshCount], { avoidReset: true });

  var lastDate = resultTable?.rows[0]?.columns[0];

  return (
    <span className={classes("ms-1", lastDate === undefined ? null : lastDate == null || DateTime.fromISO(lastDate).plus({ day: 1 }) < DateTime.local() ? "text-danger" : "text-success")} title={lastDate == null ? "Never" : DateTime.fromISO(lastDate).toFormat("DDD tt")}>
      {lastDate === undefined ? "…" : lastDate === null ? "Never Synchronized" : "Last sync: " + DateTime.fromISO(lastDate).toRelativeCalendar()}
    </span>
  );
}
