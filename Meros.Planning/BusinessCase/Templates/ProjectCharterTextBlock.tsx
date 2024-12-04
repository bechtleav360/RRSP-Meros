import * as React from 'react'
import { EntityCombo, EntityLine, PropertyRoute, TypeContext, AutoLine, LineBaseProps} from '@framework/Lines'
import { Entity, JavascriptMessage, Lite, is, toLiteFat } from '@framework/Signum.Entities';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { Navigator } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import HtmlEditorLine from '@extensions/Signum.HtmlEditor/HtmlEditorLine';
import { useAPI, useForceUpdate } from '@framework/Hooks';
import { SearchValueLine } from '@framework/Search';
import { ValueBaseProps } from '@framework/Lines/ValueBase';
import { ProjectCharterEntity, ProjectCharterMessage, ProjectCharterTextBlockEntity } from '../Meros.Planning.BusinessCase';
import { ProjectClient } from '../../../Meros.Project/ProjectClient';
import MarkdownLine from '../../Base/Templates/MarkdownLine';
import { PlanningClient } from '../../PlanningClient';
import { ShowCount } from '../../../../Framework/Extensions/Signum.Toolbar/Signum.Toolbar';

export default function ProjectCharterTextBlock(p: { ctx: TypeContext<ProjectCharterTextBlockEntity> }): React.JSX.Element | string{
  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });

  var filterOption = !ctx.value.property ? undefined : ProjectCharterEntity.isLite(p.ctx.value.owner) ? undefined : { token: "Entity." + ctx.value.property.path, value: ctx.value };

  var propertyRoutes = useAPI(() => ctx.value.owner ? Promise.resolve(null) : PlanningClient.API.getProjectCharterPropertyRoutes(), []);

  var sowCount = useAPI(signal => ctx.value.isNew || filterOption == undefined ? Promise.resolve(null) : Finder.getResultTable({
    queryName: ProjectCharterEntity,
    filterOptions: [filterOption],
    groupResults: true,
    columnOptionsMode: 'ReplaceAll',
    columnOptions: [{ token: "Count" }]
  }), [])?.rows.first().columns[0] as number;

  if (propertyRoutes === undefined)
    return JavascriptMessage.loading.niceToString();

  return (
    <div>
      {sowCount > 0 && <div className="alert alert-warning">{ProjectCharterMessage.ThisTextIsUsedInProjectChartersIfYouChangeItWillBeChangedEveryWhere.niceToString()}</div>}
      <div className="row">
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(t => t.name)} readOnly={ctx.value.owner ? true : undefined} />
        </div>
        <div className="col-sm-3">
          {propertyRoutes ? <EntityCombo ctx={ctx.subCtx(t => t.property)} data={propertyRoutes.map(pr => toLiteFat(pr))} /> : <EntityLine ctx={ctx.subCtx(t => t.property)} readOnly={true} />}
        </div>
        <div className="col-sm-3">
          {ctx.value.owner && <EntityLine ctx={ctx.subCtx(t => t.owner)} readOnly />}
        </div>
        <div className="col-sm-3">
          {!ctx.value.isNew && filterOption && <SearchValueLine ctx={ctx.subCtx({ labelColumns: 6 })} findOptions={{ queryName: ProjectCharterEntity, filterOptions: [filterOption] }} initialValue={sowCount} />}
        </div>

      </div>
      <MarkdownLine ctx={ctx.subCtx(b => b.text)} />
    </div>
  );
}

export function ProjectCharterTextBlockLine(p: { ctx: TypeContext<ProjectCharterTextBlockEntity | null>, owner: Lite<ProjectCharterEntity> | null, propertyRoute: PropertyRoute, name: string } & LineBaseProps): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  var btnDisabled = p.ctx?.value == null || is(p.ctx.value.owner, p.owner);
  return (
    <EntityCombo ctx={p.ctx} view readOnly={p.readOnly}
      remove
      findOptions={{
        queryName: ProjectCharterTextBlockEntity,
        filterOptions: [
          { token: ProjectCharterTextBlockEntity.token(t => t.property.path), value: p.propertyRoute.member?.name },
          {
            groupOperation: 'Or', filters: [
              { token: ProjectCharterTextBlockEntity.token(t => t.owner), value: p.owner },
              { token: ProjectCharterTextBlockEntity.token(t => t.owner), value: null},
            ]
          }
        ]
      }}
      onChange={async e => {
        if (e.newValue && !e.newValue.isNew) {
          var textBlock = e.newValue as ProjectCharterTextBlockEntity;
          if (!textBlock)
            return;
          if (!is(textBlock.owner, p.owner) && ProjectCharterEntity.isLite(textBlock.owner)) {
            p.ctx.value = ProjectCharterTextBlockEntity.New({ owner: p.owner, property: textBlock.property, name: p.name, text: textBlock.text });
            p.ctx.value.modified = true;
          }
          forceUpdate();
        }
      }}
      create
      onCreate={() => {
        return ProjectClient.API.getPropertyRoute(p.propertyRoute!).then(pr => {
          if (!pr)
            return;
          return Promise.resolve(ProjectCharterTextBlockEntity.New({ name: p.name, property: pr, owner: p.owner }));
        });
      }}
      extraButtons={ec => ProjectCharterEntity.isLite(p.owner) && <button className="sf-line-button input-group-text" disabled={btnDisabled} style={{ opacity: btnDisabled ? 0.3 : undefined }}
        onClick={async e => {
          e.preventDefault();

          var entity = p.ctx.value;
          if (!entity)
            return;

          var textBlock = await Navigator.view(ProjectCharterTextBlockEntity.New({ owner: p.owner, property: entity.property, name: p.name, text: entity.text }));

          if (!textBlock)
            return;
          p.ctx.value = textBlock;
          p.ctx.value.modified = true;
          forceUpdate();
        }}
        title={ProjectCharterMessage.CloneAndEdit.niceToString()}>
        <span>
          <FontAwesomeIcon icon={"pen-to-square"} />
        </span>
      </button>}
    />
  );
}
