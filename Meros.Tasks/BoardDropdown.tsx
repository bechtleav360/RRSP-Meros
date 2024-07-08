import * as React from 'react'
import { Link } from 'react-router-dom'
import { Dic } from '@framework/Globals';
import { Lite, is, getToString } from '@framework/Signum.Entities'
import { TasksClient } from './TasksClient'
import { NavDropdown } from 'react-bootstrap';
import { useAPI } from '@framework/Hooks';
import { Finder } from '@framework/Finder';
import { BoardEntity, BoardMessage } from './Meros.Tasks';
import { LinkContainer } from '@framework/Components';
import { Navigator } from '@framework/Navigator';
import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { ProjectEntity } from '../Meros.Project/Meros.Project';

export default function BoardDropdown(props: {}): React.JSX.Element | null {

  var boards = useAPI(signal => !Navigator.isViewable(BoardEntity) ? Promise.resolve(null) : TasksClient.API.boards(), []);

  var [expanded, setExpanded] = useState<string[]>([]);

  if (!boards)
    return null;

  function handleTitleClick(groupKey : string) {

    if (expanded.contains(groupKey))
      setExpanded(expanded.filter(a => a != groupKey));
    else
      setExpanded([...expanded, groupKey]);
  }

  return (
    <NavDropdown id="boardDropdown" title={BoardEntity.nicePluralName()} className="board-dropdown">
      {boards.groupBy(a => getToString(a)!.before(" >")).map(gr =>
        gr.elements.length == 1 ?
          <LinkContainer to={TasksClient.getBoardUrl(gr.elements[0])} key={gr.key} exact={true}>
            <NavDropdown.Item>
              <span className="text-muted">{getToString(gr.elements[0]).before(" > ")}{" > "}</span><span>{getToString(gr.elements[0]).after(" > ")}</span>
            </NavDropdown.Item>
          </LinkContainer> :
          <React.Fragment key={gr.key}>
            <NavDropdown.Header onClick={() => handleTitleClick(gr.key)} className="sf-pointer"><FontAwesomeIcon icon={expanded.contains(gr.key) ? "chevron-up" : "chevron-down"} />&nbsp;{gr.key} ({gr.elements.length})</NavDropdown.Header>
            {expanded.contains(gr.key) &&
              gr.elements.map(e =>
                <LinkContainer to={TasksClient.getBoardUrl(e)} key={e.id} exact={true}>
                  <NavDropdown.Item>
                    <span className="text-muted mx-2">{" • "}</span><span>{getToString(e)!.after(" > ")}</span>
                  </NavDropdown.Item>
                </LinkContainer>
              )}
          </React.Fragment>
      )}
      {boards.length > 0 && <NavDropdown.Divider />}
      <div className="px-4" style={{ minWidth: "280px" }}>
        <small>
          {BoardMessage.NoBoardsMaybeThe0IsDiscardedOrYouAreNotMemberOFThe1.niceToString().formatHtml(
            <Link to={Finder.findOptionsPath({ queryName: BoardEntity })}>{BoardEntity.niceName()}</Link>,
            <Link to={Finder.findOptionsPath({ queryName: ProjectEntity })}>{ProjectEntity.niceName()}</Link>)}
          </small>
      </div>
    </NavDropdown >
  );
}
