import * as React from 'react'
import { TypeContext, EntityDetail, AutoLine, EntityLine } from '@framework/Lines'
import { SearchControl, SearchValueLine } from '@framework/Search'
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { getMixin } from '@framework/Signum.Entities';
import { DocumentQMEntity, DocumentQMOperation, ISO9001SettingsEmbedded, ISOReportEntity, ProjectIsoMixin } from '../Meros.ISO';
import { EntityOperationContext } from '@framework/Operations';
import { OperationButton } from '@framework/Operations/EntityOperations';

export default function ProjectIso(p: { ctx: TypeContext<ProjectEntity> }) {
  var ctx = p.ctx;
  var isoMixin = getMixin(ctx.value, ProjectIsoMixin);

  var eocCreateIsoDocuments = EntityOperationContext.fromTypeContext(ctx, DocumentQMOperation.CreateISODocuments);

  return (
    <div>
      <EntityDetail ctx={ctx.subCtx(ProjectIsoMixin).subCtx(p => p.iSO9001Settings)} avoidFieldSet
        getComponent={(ectx: TypeContext<ISO9001SettingsEmbedded>) => <div className="row">
          <div className="col-sm-6">
            <AutoLine ctx={ectx.subCtx(i => i.isAgile)} />
            <AutoLine ctx={ectx.subCtx(i => i.hasMoreThanTwoMembers)} />
            <AutoLine ctx={ectx.subCtx(i => i.isMoreThan40KService)} />
          </div>
          <div className="col-sm-4">
            <AutoLine ctx={ectx.subCtx(i => i.iSO9001ProjectType)} readOnly />
            <EntityLine ctx={ectx.subCtx(i => i.isoReportCreator)} />
          </div>
          {!ctx.value.isNew && <div className="col-sm-2">
            {eocCreateIsoDocuments && (isoMixin.iSO9001Settings?.iSO9001ProjectType == 'ISO9001UseBFP' || isoMixin.iSO9001Settings?.iSO9001ProjectType == 'ISO9001UseSEF') &&
              <OperationButton eoc={eocCreateIsoDocuments} size={"sm" as any} className=""></OperationButton>}
            <SearchValueLine ctx={ctx} findOptions={{
              includeDefaultFilters: false,
              queryName: DocumentQMEntity,
              filterOptions: [{ token: DocumentQMEntity.token(d => d.project), value: ctx.value }]
            }} />

          </div>}
        </div>}
      />
      {!ctx.value.isNew && <SearchControl
        create={false}
        findOptions={{
          queryName: ISOReportEntity,
          filterOptions: [
            { token: ISOReportEntity.token(a => a.project), value: ctx.value },
          ],
        }}
      />}
    </div>

  );
}
