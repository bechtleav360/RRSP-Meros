import React from 'react';
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Constructor } from '@framework/Constructor';
import { Finder } from '@framework/Finder';
import { Lite, SearchMessage, getToString } from '@framework/Signum.Entities';
import { EntityOperationSettings, Operations } from '../../../Framework/Signum/React/Operations';
import { DomainAssignedLabelByParentEntity, DomainAssignedLabelByParentOperation, DomainAssignedLabelEntity, DomainAssignedLabelOperation, DomainLabelEntity, DomainLabelLiteModel, DomainLabelMessage } from './Meros.PortfolioExt.DomainLabel';
import { ProjectClient } from '../../Meros.Project/ProjectClient';
import { IDomainEntity, ProjectEntity } from '../../Meros.Project/Meros.Project';
import { Color } from '../../../Framework/Signum/React/Basics/Color';
import { DashboardClient } from '../../../Framework/Extensions/Signum.Dashboard/DashboardClient';
import { ProgramEntity } from '../../Meros.Project/Program/Meros.Project.Program';
import { PortfolioEntity } from '../../Meros.Project/Portfolio/Meros.Project.Portfolio';
import { OverlayTrigger, Popover } from 'react-bootstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { TextHighlighter } from '@framework/Components/Typeahead';


export namespace DomainLabelClient {

  export function start(options: { routes: RouteObject[] }): void {

    DashboardClient.Options.registerCustomPartRenderer(ProjectEntity, "DomainLabelsPart", () => import("./Templates/DomainLabelsPart"), { withPanel: false });
    DashboardClient.Options.registerCustomPartRenderer(ProgramEntity, "DomainLabelsPart", () => import("./Templates/DomainLabelsPart"), { withPanel: false });
    DashboardClient.Options.registerCustomPartRenderer(PortfolioEntity, "DomainLabelsPart", () => import("./Templates/DomainLabelsPart"), { withPanel: false });

    Navigator.addSettings(new EntitySettings(DomainLabelEntity, t => import('./Templates/DomainLabel'), {
      renderLite: (lite, hl) => {
        if (DomainLabelLiteModel.isInstance(lite.model)) {
          var color = lite.model.color ?? 'gray';

          return (
            <small style={{
              whiteSpace: "nowrap",
              color: Color.parse(color).opositePole().toString(),
              borderColor: color,
              backgroundColor: color,
              padding: "1px 4px",
            }} title={getToString(lite.model)}>
              {hl.highlight(getToString(lite.model))}
            </small>
          );
        }

        if (typeof lite.model == "string")
          return hl.highlight(lite.model);

        return lite.EntityType;
      }
    }));
    Navigator.addSettings(new EntitySettings(DomainAssignedLabelEntity, t => import('./Templates/DomainAssignedLabel')));

    Operations.addSettings(new EntityOperationSettings(DomainAssignedLabelOperation.AssignLabel, {
      isVisible: () => false,      
      contextual: {
        isVisible: coc => Navigator.isViewable(coc.getLite()),
        hideOnCanExecute: true,
        icon: "tags",
        color: "primary",
        onClick: async coc => {
          const domainLite = coc.getLite() as Lite<IDomainEntity>;

          const assignedLabels = await Finder.getResultTableTyped({
            queryName: DomainAssignedLabelEntity,
            filterOptions: [{ token: DomainAssignedLabelEntity.token(a => a.domain), value: domainLite }]
          }, {
            label: DomainAssignedLabelEntity.token(a => a.label)
          });

          const labelLites = assignedLabels.map(row => row.label);

          const label = await Finder.find({
            queryName: DomainLabelEntity,
            filterOptions: [
              labelLites.length > 0 ? { token: DomainLabelEntity.token(a => a.entity), operation: "IsNotIn", value: labelLites, frozen: true } : undefined,
            ]
          }, {
            message: DomainLabelMessage.SelectLabel.niceToString()
          });

          if (label)
            coc.defaultClick(label);
        }
      }
    }));

    Operations.addSettings(new EntityOperationSettings(DomainAssignedLabelOperation.RemoveLabel, {
      isVisible: () => false,
      contextual: {
        isVisible: coc => Navigator.isViewable(coc.getLite()),
        hideOnCanExecute: true,
        icon: "tag",
        iconColor: "danger",
        onClick: async coc => {
          const domainLite = coc.getLite();

          const label = await Finder.find({
            queryName: DomainAssignedLabelEntity,
            filterOptions: [
              { token: DomainAssignedLabelEntity.token(a => a.domain), value: domainLite, frozen: true },
            ],
            columnOptions: [
              { token: DomainAssignedLabelEntity.token(a => a.label) }
            ],
            columnOptionsMode: "ReplaceAll"
          }, {
            message: DomainLabelMessage.SelectLabelToRemoveFrom0.niceToString(getToString(domainLite))
          });

          if (label) {
            coc.defaultClick(label);
          }
        }
      }
    }));

    Operations.addSettings(new EntityOperationSettings(DomainAssignedLabelByParentOperation.AssignLabelByParent, {
      isVisible: () => false,
      contextual: {
        isVisible: coc => Navigator.isViewable(coc.getLite()),
        hideOnCanExecute: true,
        icon: "tags",
        color: "primary",
        onClick: async coc => {
          const domainLite = coc.getLite() as Lite<IDomainEntity>;

          const assignedLabels = await Finder.getResultTableTyped({
            queryName: DomainAssignedLabelByParentEntity,
            filterOptions: [{ token: DomainAssignedLabelByParentEntity.token(a => a.child), value: domainLite }]
          }, {
            label: DomainAssignedLabelByParentEntity.token(a => a.label)
          });

          const labelLites = assignedLabels.map(row => row.label);

          const label = await Finder.find({
            queryName: DomainLabelEntity,
            filterOptions: [
              labelLites.length > 0 ? { token: DomainLabelEntity.token(a => a.entity), operation: "IsNotIn" as any, value: labelLites, frozen: true } : undefined,
            ]
          }, {
            message: DomainLabelMessage.SelectLabel.niceToString()
          });

          if (label)
            coc.defaultClick(label);
        }
      }
    }));

    Operations.addSettings(new EntityOperationSettings(DomainAssignedLabelByParentOperation.RemoveLabelByParent, {
      isVisible: () => false,
      contextual: {
        isVisible: coc => Navigator.isViewable(coc.getLite()),
        hideOnCanExecute: true,
        icon: "tag",
        iconColor: "danger",
        onClick: async coc => {
          const domainLite = coc.getLite();

          const label = await Finder.find({
            queryName: DomainAssignedLabelByParentEntity,
            filterOptions: [
              { token: DomainAssignedLabelByParentEntity.token(a => a.child), value: domainLite, frozen: true },
            ],
            columnOptions: [
              { token: DomainAssignedLabelByParentEntity.token(a => a.label) }
            ],
            columnOptionsMode: "ReplaceAll"
          }, {
            message: DomainLabelMessage.SelectLabelToRemoveFrom0.niceToString(getToString(domainLite))
          });

          if (label) {
            coc.defaultClick(label);
          }
        }
      }
    }));

    Finder.formatRules.push({
      name: "DomainAllLabelsTooltip",
      isApplicable: qt => qt.fullKey == "Entity.LabelsToolTip",
      formatter: qt => {        
        return new Finder.CellFormatter((cell, ctx) => cell ? <DomainAllLabelsToolTip cell={cell} /> : undefined, false, "centered-cell");
      }
    });
  }

  export namespace API {
  }
}

export function DomainAllLabelsToolTip(p: { cell: DomainLabelToolTipModel }): React.JSX.Element | null {
  if (!p.cell?.labels || p.cell.labels.length === 0) {
    return null;
  }

  return (
    <OverlayTrigger
      trigger={["hover", "focus"]}
      placement={"bottom"}
      overlay={
        <Popover>
          <Popover.Body style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
            {p.cell.labels.orderBy(l => getToString(l).toLowerCase()).map(label => Navigator.renderLite(label))}
          </Popover.Body>
        </Popover>
      }>
      <FontAwesomeIcon icon="tags" style={{ cursor: "pointer" }} tabIndex={0} />
    </OverlayTrigger>
  );
}

interface DomainLabelToolTipModel {
  labels: Lite<DomainLabelEntity>[];
}
