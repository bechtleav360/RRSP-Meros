import React from "react";
import { AutoLine, EntityStrip, TypeContext } from "../../../Framework/Signum/React/Lines";
import { PortfolioEvaluationDimensionEntity, ProjectInitiationRequestEntity, ProjectInitRequestMessage, ProjectPrioritizationEntity } from "../Meros.Portfolio";
import { PortfolioComponents } from "./Portfolio";
import { Finder } from "@framework/Finder";
import { ColumnOption } from "@framework/FindOptions";
import { getToString, is, Lite } from "@framework/Signum.Entities";
import { softCast } from "@framework/Globals";
import { useAPI, useForceUpdate } from "@framework/Hooks";
import { DimensionScore, ProjectInitPack, RadarChart } from "./RadarChart";
import { ProjectEntity } from "../../Meros.Project/Meros.Project";

export default function ProjectPrioritization(p: { ctx: TypeContext<ProjectPrioritizationEntity> }): React.JSX.Element {
  var dimensions = Finder.useFetchLites({
    queryName: PortfolioEvaluationDimensionEntity,
    filterOptions: [{
      token: PortfolioEvaluationDimensionEntity.token(a => a.entity.globalConfiguration),
      operation: "DistinctTo"
    }],
  });

  var projects = useAPI(() => dimensions && Finder.getResultTable({
    queryName: ProjectInitiationRequestEntity,
    filterOptions: [{ token: ProjectInitiationRequestEntity.token(a => a.portfolio), value: p.ctx.value.portfolio, frozen: true }],
    columnOptionsMode: "ReplaceAll",
      columnOptions: [
          ProjectInitiationRequestEntity.token(a => a.entity.priority),
      ...dimensions.map(dim => softCast<ColumnOption>({
        token: ProjectInitiationRequestEntity.token(a => a.entity).indexer(ProjectInitRequestMessage.Dimension.name, getToString(dim))
      }))
    ],
    pagination: { mode: "All" }
  }), [p.ctx.value.portfolio, dimensions]);


  const [hover, setHover] = React.useState<Lite<ProjectInitiationRequestEntity> | null>(null);


  var projectsPacks = projects && projects.rows.map<ProjectInitPack>(rr => {
    return ({
      label: rr.entity as Lite<ProjectInitiationRequestEntity>,
      color: "#888",
      filled: is(rr.entity, hover),
      dimensions: dimensions!.map<DimensionScore>((d, i) => ({
        dimension: d,
        score: rr.columns[i + 1],
      }))
    });
  });

  const forceUpdate = useForceUpdate();

    const ctx = p.ctx.subCtx({
        formGroupStyle: 'Basic'   });
  return (
    <div>
      <div className="row">
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.portfolio)} readOnly />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.state)} readOnly />
        </div>
          </div>

          <div className="row">
              <div className="col-sm-6">
                  <EntityStrip ctx={ctx.subCtx(a => a.projects)} vertical remove={false} create={false} onChange={() => {
                      var currentOrder = projects?.rows.orderBy(a => a.columns[0]).map(a => a.entity?.id).join(", ");
                      var newORder = ctx.value.projects.map(a => a.element.id).join(", ");

                      ctx.value.hasChanges = currentOrder != newORder;
                      ctx.value.modified = true;
                      forceUpdate();

                  }}
                      findOptions={{
                          queryName: ProjectInitiationRequestEntity,
                          filterOptions: [
                              { token: ProjectInitiationRequestEntity.token(p => p.portfolio), value: ctx.value.portfolio, frozen: true },
                          ]
                      }}

                      onItemContainerHtmlAttributes={pir => ({
                          onMouseEnter: () => setHover(pir),
                          onMouseLeave: () => setHover(null)
                      })}
                  />
                  {dimensions && projects && <RadarChart dimension={dimensions} w={400} h={400}
                      projects={projectsPacks?.orderByDescending(a => a.dimensions.sum(a => a.score ?? 0)) ?? []} />
                  }
              </div>
              <div className="col-sm-6">
                  <AutoLine ctx={ctx.subCtx(a => a.comment)} mandatory={p.ctx.value.hasChanges}  />
                  <AutoLine ctx={ctx.subCtx(a => a.declineComment)} hideIfNull />
              </div>
          </div>

     

    

    </div>
  );
}
