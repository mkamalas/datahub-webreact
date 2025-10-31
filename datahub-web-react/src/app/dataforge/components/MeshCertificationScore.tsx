import { Row, Col, Tooltip } from 'antd';
import { StarFilled, InfoCircleOutlined } from '@ant-design/icons';
import { LaunchOutlined } from '@mui/icons-material';
import styled from 'styled-components/macro';
import { EntityType } from '../../../types.generated';
import { Link } from 'react-router-dom';
import RenderStarRate from '@app/entity/shared/tabs/MeshCertScore/components/RenderStarRate';
import { useEntityRegistry } from '@src/app/useEntityRegistry';
import toolTips from '../../dataforge/productRegistration/ProductTooltips.json';

const ScoreTitle = styled.p`
  color: rgba(0, 0, 0, 0.85);
  font-family: 'Enterprise Sans VF';
  font-size: 14px;
  font-weight: 500;
  margin: 0px !important;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const ScoreMeta = styled.p`
  font-size: 14px;
  font-weight: 500;
  color: #595959;
  margin: 0px;
`;

const ScoreHighlight = styled.span`
  font-weight: 300;
  color: #262626;
  margin-left: 8px;
`;

const MeshCertificationScore = ({dataProduct}) : JSX.Element => {

  const entityRegistry = useEntityRegistry();
  const certScoreData = dataProduct?.certificationScore;
  const overallScore = certScoreData?.scoreCards[0]?.qualityScore;   

  // Format the updated time
  const updatedTime = certScoreData?.scoreCards[0]?.lastCalculatedTime?.time;
  const formattedUpdatedTime = updatedTime ? new Date(updatedTime).toLocaleDateString('en-US') : 'N/A';

  const tooltips = JSON.parse(JSON.stringify(toolTips));

  return (
    <>
      <Row gutter={[8, 8]} style={{ marginBottom: '24px' }}>
        <Col span={24}>
          <ScoreTitle>
            Current Mesh Certification Score:
            <Tooltip title={
              <div>
                {tooltips.product_form.certification_score.mesh_certification_score_tt}{' '}
                <a
                  className="data-use-hyperlink"
                  target="_blank"
                  href={tooltips.product_form.certification_score.mesh_certification_score_link}
                  rel="noreferrer"
                  style={{ color: '#1890ff' }}
                >
                  {tooltips.product_form.certification_score.mesh_certification_score_link_text}
                </a>
                {' '}document.
              </div>
            }>
              <InfoCircleOutlined style={{ color: '#0066F5' }} />
            </Tooltip>
            <RenderStarRate value={overallScore} /> 
          </ScoreTitle>
        </Col>
        <Col span={24}>
          <ScoreTitle>
            Updated:<ScoreHighlight>{formattedUpdatedTime}</ScoreHighlight>
          </ScoreTitle>
        </Col>
        {dataProduct?.urn && dataProduct?.urn !== 'new' && (
          <Col span={24}>
            <Link
                className="content-name"
                to={`${entityRegistry.getEntityUrl(EntityType.DataProduct, dataProduct?.urn)}/meshCertScore`}
                target="_blank"
                style={{ fontSize: '14px', color: '#0066F5' }}
              >
              Score details <LaunchOutlined style={{ fontSize: '14px' }} /> 
            </Link>
          </Col>
        )}
      </Row>
    </>
  );
};

export default MeshCertificationScore;
