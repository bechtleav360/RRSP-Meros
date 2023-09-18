import * as React from 'react'
import { EntityCombo, EntityLine, PropertyRoute, TypeContext, ValueLine, ValueLineProps } from '@framework/Lines'
import { StatementOfWorkEntity, StatementOfWorkMessage, StatementOfWorkServiceTemplateEntity, StatementOfWorkTemplateEntity, TextBlockEntity } from '../Meros.StatementOfWork';
import { Entity, Lite } from '@framework/Signum.Entities';
import { API } from '../StatementOfWorkClient';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import * as Navigator from '@framework/Navigator'
import * as Finder from '@framework/Finder'
import HtmlEditorLine from '@extensions/Signum.HtmlEditor/HtmlEditorLine';
import { useAPI, useForceUpdate } from '@framework/Hooks';
import { SearchValueLine } from '@framework/Search';

export default function TextBlock(p: { ctx: TypeContext<TextBlockEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 2 });

  var filterOption = StatementOfWorkTemplateEntity.isLite(ctx.value.parent) ?
    { token: "Entity." + ctx.value.property.path, value: ctx.value } : { token: "Entity.Services.Any." + ctx.value.property.path, value: ctx.value };

  var sowCount = useAPI(signal => ctx.value.isNew ? Promise.resolve(null) : Finder.getResultTable({
    queryName: StatementOfWorkEntity,
    filterOptions: [filterOption],
    groupResults: true,
    columnOptionsMode: 'ReplaceAll',
    columnOptions: [{ token: "Count" }]
  }), [ctx.value], { avoidReset: true })?.rows.first().columns[0] as number;

  var sowTemplateCount = useAPI(signal => ctx.value.isNew ? Promise.resolve(null) : Finder.getResultTable({
    queryName: StatementOfWorkTemplateEntity,
    filterOptions: [filterOption],
    groupResults: true,
    columnOptionsMode: 'ReplaceAll',
    columnOptions: [{ token: "Count" }]
  }), [ctx.value], { avoidReset: true })?.rows.first().columns[0] as number;

  if (sowCount === undefined || sowTemplateCount === undefined)
    return null;

  return (
    <div>
      {sowCount > 0 && <div className="alert alert-warning">{StatementOfWorkMessage.ThisTextIsUsedInStatementOfWorksIfYouChangeItWillBeChangedEveryWhere.niceToString()}</div>}
      <div className="row mb-2">
        <div className="col-sm-6">
          <ValueLine ctx={ctx.subCtx(t => t.name)} readOnly />

          <div className="row">
            <div className="col-sm-6">
              <SearchValueLine ctx={ctx.subCtx({ labelColumns: 6 })} findOptions={{ queryName: StatementOfWorkEntity, filterOptions: [filterOption] }} initialValue={sowCount} />
            </div>
            <div className="col-sm-6">
              <SearchValueLine ctx={ctx.subCtx({ labelColumns: 6 })} findOptions={{ queryName: StatementOfWorkTemplateEntity, filterOptions: [filterOption] }} initialValue={sowTemplateCount} />
            </div>
          </div>


        </div>
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(t => t.parent)} readOnly />
          <EntityLine ctx={ctx.subCtx(t => t.property)} readOnly />
        </div>
      </div>
      <HtmlEditorLine
        ctx={ctx.subCtx(t => t.text)}
        readOnly={ctx.readOnly}
        spellCheck
      />
    </div>
  );
}

export function TextBlockLine(p: { ctx: TypeContext<TextBlockEntity | null>, parent: Lite<Entity> | null, propertyRoute: PropertyRoute, name: string } & ValueLineProps) {
  const forceUpdate = useForceUpdate();

  return (
    <EntityCombo ctx={p.ctx} view readOnly={p.readOnly}
      findOptions={{
        queryName: TextBlockEntity,
        filterOptions: [
          { token: TextBlockEntity.token(t => t.property.path), value: p.propertyRoute.member?.name },
          { token: TextBlockEntity.token(t => t.property.rootType.cleanName), value: p.propertyRoute.parent?.rootType?.name },
          { token: TextBlockEntity.token(t => t.parent), value: p.parent },
        ]
      }}
      create
      onCreate={() => {
        return API.getPropertyRoute(p.propertyRoute!).then(pr => {
          if (!pr)
            return;
          return Promise.resolve(TextBlockEntity.New({ name: p.name, property: pr, parent: p.parent }));
        });
      }}
      extraButtonsAfter={() => <button className="sf-line-button input-group-text" disabled={p.ctx.value == null}
        onClick={async e => {
          e.preventDefault();

          var property = await API.getPropertyRoute(p.propertyRoute);
          if (!property)
            return;
          var textBlock = await Navigator.view(TextBlockEntity.New({ parent: p.parent, property: property, name: p.name }));

          if (!textBlock)
            return;
          p.ctx.value = textBlock;
          p.ctx.value.modified = true;
          forceUpdate();
        }}
        title={StatementOfWorkMessage.CloneAndEdit.niceToString()}>
        <span>
          <FontAwesomeIcon icon={["far", "square"]} />
          <FontAwesomeIcon icon={["fas", "pen-to-square"]} transform="left-9 up-4" />
        </span>
      </button>}
    />
  );
}
