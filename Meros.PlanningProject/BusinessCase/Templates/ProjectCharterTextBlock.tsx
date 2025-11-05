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
import { CharterEntity, ProjectCharterMessage, CharterTextBlockEntity } from '../Meros.Planning.BusinessCase';
import { ProjectClient } from '../../../Meros.Project/ProjectClient';
import MarkdownLine from '../../Base/Templates/MarkdownLine';
import { PlanningClient } from '../../PlanningClient';
import { ShowCount } from '../../../../Framework/Extensions/Signum.Toolbar/Signum.Toolbar';

export default function CharterTextBlock(p: { ctx: TypeContext<CharterTextBlockEntity> }): React.JSX.Element | string{
  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });

  var filterOption = !ctx.value.property ? undefined : CharterEntity.isLite(p.ctx.value.charter) ? undefined : { token: "Entity." + ctx.value.property.path, value: ctx.value };

  var propertyRoutes = useAPI(() => ctx.value.charter ? Promise.resolve(null) : PlanningClient.API.getProjectCharterPropertyRoutes(), []);

  var sowCount = useAPI(signal => ctx.value.isNew || filterOption == undefined ? Promise.resolve(null) : Finder.getResultTable({
    queryName: CharterEntity,
    filterOptions: [filterOption],
    groupResults: true,
    columnOptionsMode: 'ReplaceAll',
    columnOptions: [{ token: "Count" }]
  }), [])?.rows.first().columns[0] as number;

  if (propertyRoutes === undefined)
    return JavascriptMessage.loading.niceToString();

  return (
    <div>
      {sowCount > 0 && <div className="alert alert-warning">{ProjectCharterMessage.ThisTextIsUsedInChartersIfYouChangeItWillBeChangedEveryWhere.niceToString()}</div>}
      <div className="row">
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(t => t.name)} readOnly={ctx.value.charter ? true : undefined} />
        </div>
        <div className="col-sm-3">
          {propertyRoutes ? <EntityCombo ctx={ctx.subCtx(t => t.property)} data={propertyRoutes.map(pr => toLiteFat(pr))} /> : <EntityLine ctx={ctx.subCtx(t => t.property)} readOnly={true} />}
        </div>
        <div className="col-sm-3">
          {ctx.value.charter && <EntityLine ctx={ctx.subCtx(t => t.charter)} readOnly />}
        </div>
        <div className="col-sm-3">
          {!ctx.value.isNew && filterOption && <SearchValueLine ctx={ctx.subCtx({ labelColumns: 6 })} findOptions={{ queryName: CharterEntity, filterOptions: [filterOption] }} initialValue={sowCount} />}
        </div>

      </div>
      <MarkdownLine ctx={ctx.subCtx(b => b.text)} />
    </div>
  );
}

export function ProjectCharterTextBlockLine(p: { ctx: TypeContext<CharterTextBlockEntity | null>, charter: Lite<CharterEntity> | null, propertyRoute: PropertyRoute, name: string } & LineBaseProps): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  var btnDisabled = p.ctx?.value == null || is(p.ctx.value.charter, p.charter);
  return (
    <EntityCombo ctx={p.ctx} view readOnly={p.readOnly}
      remove
      findOptions={{
        queryName: CharterTextBlockEntity,
        filterOptions: [
          { token: CharterTextBlockEntity.token(t => t.property.path), value: p.propertyRoute.member?.name },
          {
            groupOperation: 'Or', filters: [
              { token: CharterTextBlockEntity.token(t => t.charter), value: p.charter },
              { token: CharterTextBlockEntity.token(t => t.charter), value: null},
            ]
          }
        ]
      }}
      onChange={async e => {
        if (e.newValue && !e.newValue.isNew) {
          var textBlock = e.newValue as CharterTextBlockEntity;
          if (!textBlock)
            return;
          if (!is(textBlock.charter, p.charter) && CharterEntity.isLite(textBlock.charter)) {
            p.ctx.value = CharterTextBlockEntity.New({ charter: p.charter, property: textBlock.property, name: p.name, text: textBlock.text });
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
          return Promise.resolve(CharterTextBlockEntity.New({ name: p.name, property: pr, charter: p.charter }));
        });
      }}
      extraButtons={ec => CharterEntity.isLite(p.charter) &&
        <button
          type="button"
          className="sf-line-button input-group-text"
          disabled={btnDisabled}
          aria-disabled={btnDisabled}
          style={{ opacity: btnDisabled ? 0.3 : undefined }}
          onClick={async e => {
          e.preventDefault();

          var entity = p.ctx.value;
          if (!entity)
            return;

          var textBlock = await Navigator.view(CharterTextBlockEntity.New({ charter: p.charter, property: entity.property, name: p.name, text: entity.text }));

          if (!textBlock)
            return;
          p.ctx.value = textBlock;
          p.ctx.value.modified = true;
          forceUpdate();
        }}
        title={ProjectCharterMessage.CloneAndEdit.niceToString()}>
        <span>
          <FontAwesomeIcon aria-hidden={true} icon={"pen-to-square"} />
        </span>
      </button>}
    />
  );
}
