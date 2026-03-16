import * as React from 'react'
import { useParams } from 'react-router'
import { JavascriptMessage, Lite, SearchMessage, getToString, parseLite } from '@framework/Signum.Entities';
import { Navigator } from '../../../../Framework/Signum/React/Navigator';
import { IDomainEntity, ProjectEntity } from '../../../Meros.Project/Meros.Project';
import { InitiationMessage } from '../Meros.PortfolioExt.InitiationRequest';
import { getTypeInfo } from '@framework/Reflection';
import { SearchControl } from '../../../../Framework/Signum/React/Search';
import { ProgramEntity, ProgramOperation } from '../../../Meros.Project/Program/Meros.Project.Program';
import { Operations } from '../../../../Framework/Signum/React/Operations';
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal';
import { PortfolioEntity, ProjectParentOperation, ProjectPortfolioMixin } from '../../../Meros.Project/Portfolio/Meros.Project.Portfolio';
import { FontAwesomeIcon } from '../../../../Framework/Signum/React/Lines';
import { FilterFieldMessage } from '../../../../Framework/Signum/React/Signum.DynamicQuery.Tokens';
import { CollectionMessage } from '../../../../Framework/Signum/React/Signum.External';

export default function DomainCompositionPage(): React.JSX.Element | string {
  const params = useParams() as { domainKey: string };
  var domain = React.useMemo(() => parseLite(params.domainKey) as Lite<IDomainEntity>, [params.domainKey]);
  var domainType = getTypeInfo(domain.EntityType);
  Navigator.useFillToString(domain);
  return (
    <div>
      <h3>{InitiationMessage._0Composition.niceToString(domainType.niceName)}</h3>
      {PortfolioEntity.isLite(domain) && <SearchControl
        showTitle='h4'
        create={false}
        findOptions={{
          queryName: ProgramEntity,
          filterOptions: [{ token: ProgramEntity.token(p => p.portfolio), value: domain, frozen: true }],
          columnOptionsMode: 'ReplaceAll',
          columnOptions: [
            { token: ProgramEntity.token(p => p.entity) },
            { token: ProgramEntity.token(p => p.entity.manager) },
            { token: ProgramEntity.token(p => p.entity).expression("FinancialInfo") },
            { token: ProgramEntity.token(p => p.entity).expression("ApprovedInitiationRequest") },
          ],
        }}
        extraButtons={sc => [{
          order: -1,
          button: <button
            className="btn btn-sm btn-warning"
            onClick={async () => {
              const selectedPrograms = sc.getSelectedEntities();
              if (selectedPrograms.length === 0) return;

              let list = selectedPrograms.map(a => getToString(a)).joinComma(CollectionMessage.And.niceToString());
              let tn = selectedPrograms.length > 1 ? ProgramEntity.nicePluralName() : ProgramEntity.niceName();

              var res = await MessageModal.show({
                title: InitiationMessage.DetachFrom0.niceToString(domainType.niceName),
                message: InitiationMessage.YouAreAboutToRemove01FromThis2DoYouWantToContinue.niceToString().formatHtml(<strong className='text-danger'>{list}</strong>, tn, domainType.niceName),
                style: 'warning',
                buttons: 'ok_cancel'
              });
              if (res == 'cancel')
                return;

              await Operations.API.executeMultiple(
                selectedPrograms,
                ProgramOperation.DetachFromParent.key,
                {}
              );
              sc.doSearch({ dataChanged: true });
            }}
            disabled={sc.getSelectedEntities().length === 0}
          >
            <FontAwesomeIcon className='me-2' icon="unlink" />{InitiationMessage.DetachFrom0.niceToString(domainType.niceName)}
          </button>
        }]}
      />}

      <SearchControl
        
        showTitle='h4'
        create={false}
        findOptions={{
          queryName: ProjectEntity,
          filterOptions: [{ token: ProjectEntity.token(p => p.entity).mixin(ProjectPortfolioMixin).append(p => p.parentDomain), value: domain, frozen: true }],
          columnOptionsMode: 'ReplaceAll',
          columnOptions: [
            { token: ProjectEntity.token(p => p.entity) },
            { token: ProjectEntity.token(p => p.entity.manager) },
            { token: ProjectEntity.token(p => p.entity).expression("FinancialInfo") },
            { token: ProjectEntity.token(p => p.entity).expression("ApprovedInitiationRequest") },
          ],
        }}
        extraButtons={sc => [{
          order: -1,
          button: <button
            className="btn btn-sm btn-warning"
            onClick={async () => {
              const selectedProjects = sc.getSelectedEntities();
              if (selectedProjects.length === 0) return;

              let list = selectedProjects.map(a => getToString(a)).joinComma(CollectionMessage.And.niceToString());
              let tn = selectedProjects.length > 1 ? ProjectEntity.nicePluralName() : ProjectEntity.niceName();

              var res = await MessageModal.show({
                title: InitiationMessage.DetachFrom0.niceToString(domainType.niceName),
                message: InitiationMessage.YouAreAboutToRemove01FromThis2DoYouWantToContinue.niceToString().formatHtml(<strong className='text-danger'>{list}</strong>, tn, domainType.niceName),
                style: 'warning',
                buttons: 'ok_cancel'
              });
              if (res == 'cancel')
                return;

              await Operations.API.executeMultiple(
                selectedProjects,
                ProjectParentOperation.DetachFromParent.key,
                {}
              );
              sc.doSearch({ dataChanged: true });
            }}
            disabled={sc.getSelectedEntities().length === 0}
          >
            <FontAwesomeIcon className='me-2' icon="unlink" />{InitiationMessage.DetachFrom0.niceToString(domainType.niceName)}
          </button>
        }]}
      />
    </div>
  );
}

