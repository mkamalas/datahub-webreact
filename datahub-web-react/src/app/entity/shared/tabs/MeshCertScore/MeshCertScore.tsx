import './components/MeshCertScore.less';

import { InfoCircleOutlined, SyncOutlined } from '@ant-design/icons';
import { Button, Collapse, Tooltip, message, Tag } from 'antd';
import styled from 'styled-components';
import { useState } from 'react';
import RenderStarRate from './components/RenderStarRate';
import { DropdownTable } from './components/DropdownTable';
import { useCalculateCertificationScoreMutation } from '@graphql/optumCertification.generated';
import { isMeshCertificationInScopeFromRaw, MESH_CERTIFICATION_URN } from '@app/dataforge/shared';
import toolTips from '../../../../dataforge/productRegistration/ProductTooltips.json';

const MeshCertScoreContainer = styled.div`
    width: 100%;
    height: 780px;
    background: #fafafa;
`;

const HeaderContainer = styled.div`
    padding: 16px 20px;
    width: 100%;
`;

const HeaderText = styled.div`
    font-family: 'Enterprise Sans VF';
    line-height: 22px;
    display: flex;
    align-items: center;
    gap: 8px;
`;

const BodyContainer = styled.div`
    padding: 16px 20px;
    width: 100%;
`;

const MeshRecalculateBtn = styled(Button)<{ isPrimary: boolean; baseColor: string }>`
    display: ${(props) => (props?.hidden ? 'none' : 'flex')};
    padding: 4px 15px;
    justify-content: center;
    align-items: center;
    gap: 4px;
    border-radius: 360px;
    color: ${(props) => (props.isPrimary ? '#fff' : props.baseColor)};
    border: 1.5px solid ${(props) => props.baseColor};
    background: ${(props) => (props.isPrimary ? props.baseColor : '#fff')};
    box-shadow: 0px 2px 0px 0px rgba(0, 0, 0, 0.02);
    &:disabled {
        background: #939a9e;
        border: 1.5px solid #939a9e;
    }
`;

const preDefinedCategoryOrder = [
    "Data Mesh Enablement",
    "Enterprise Data Standards & Mesh Certification",
    "Centralized Data Mastering",
    "Governance, Compliance & Security",
    "Self-Service",
];

export const MeshCertScoreTab = ({props}) => {
    const { Panel } = Collapse;
    const [isRecalculatingModalVisible, setIsRecalculatingModalVisible] = useState(false);
    const [isFirstTimeCalculation, setIsFirstTimeCalculation] = useState(false);

    const certScoreData = props?.data?.dataProduct?.certificationScore;
    const certScoreDataDropdown = certScoreData?.scoreCards[0];
    const overallScore = certScoreData?.scoreCards[0]?.qualityScore;   
    // Get URNs for recalculation
    const urn = props?.data?.dataProduct?.urn;
    const certificationUrn = MESH_CERTIFICATION_URN;
    const [calculateCertificationScore] = useCalculateCertificationScoreMutation();

    const isMeshCertificationInScope = isMeshCertificationInScopeFromRaw(props?.data?.dataProduct);
    // Format the updated time
    const updatedTime = certScoreData?.scoreCards[0]?.lastCalculatedTime?.time;
    const formattedUpdatedTime = updatedTime ? new Date(updatedTime).toLocaleString('en-US') : 'N/A';

    const lastRequestTime = certScoreData?.scoreCards[0]?.lastRequestTime?.time;
    const disableRecalculate = props?.data?.dataProduct?.properties?.productStatus === 'PUBLISHED' && !props?.data?.dataProduct?.properties?.latestVersion;
    
    // Determine if the score is in progress
    const isScoreInProgress = (lastRequestTime && updatedTime) 
        ? lastRequestTime > updatedTime 
        : isFirstTimeCalculation || isRecalculatingModalVisible;

    // Sort category scores based on the predefined category order
    const sortedCategoryScores = certScoreDataDropdown?.categoryScores?.sort((categoryA: any, categoryB: any) => {
        const categoryAIndex = preDefinedCategoryOrder.indexOf(categoryA.category);
        const categoryBIndex = preDefinedCategoryOrder.indexOf(categoryB.category);
    
        // Assign Infinity to categories not found in the predefined order which places them at the bottom
        const adjustedCategoryAIndex = categoryAIndex === -1 ? Infinity : categoryAIndex;
        const adjustedCategoryBIndex = categoryBIndex === -1 ? Infinity : categoryBIndex;
    
        return adjustedCategoryAIndex - adjustedCategoryBIndex;
    }) || [];
    
    const items =
        sortedCategoryScores?.map((categoryScore: any, index: number) => {
            const categoryScoreValue = categoryScore.qualityScore          

            return {
                key: `${index + 1}`, // Dynamically set the key
                label: (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                        {categoryScore.category} {/* Use category name dynamically */}
                        <RenderStarRate value={categoryScoreValue} isSmallFont={true} /> {/* Use the new quality score */}
                    </div>
                ),
                children: <DropdownTable certData={certScoreDataDropdown} category={categoryScore.category} />,
            };
        }) || [];

    const refreshProduct = async (index) => {
        props?.productRefetch?.();
        if (index < 10)
            setTimeout(() => refreshProduct(index + 1), 30000);
        else {
            // Reset first-time calculation state after polling completes
            setIsFirstTimeCalculation(false);
        }
    };

    const handleRecalculate = async () => {
        // Detect if this is first-time calculation (no previous score)
        const isFirstTime = !overallScore || overallScore === 'N/A' || overallScore === null;
        
        setIsRecalculatingModalVisible(true);
        if (isFirstTime) {
            setIsFirstTimeCalculation(true);
        }

        try {
            await calculateCertificationScore({
                variables: {
                    urn: urn, 
                    certificationUrn: certificationUrn,
                },
            });
            props?.productRefetch?.();
            refreshProduct(1);
            message.success({
                content:
                    "The data mesh certification score will take a few minutes to calculate. Until it's available, a 'score in progress' message will be displayed",
                duration: 5,
            });
            setIsRecalculatingModalVisible(false);
        } catch (error: any) {
            setIsRecalculatingModalVisible(false);
            setIsFirstTimeCalculation(false);
            message.error({
                content:
                    'Catalog is experiencing errors while calculating the score for the product. Please reach out to Catalog Support for assistance',
                duration: 5,
            });
        }
    };
    
    const tooltips = JSON.parse(JSON.stringify(toolTips));

    return (
        <MeshCertScoreContainer>
            <HeaderContainer>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <HeaderText>
                        Overall Mesh Certification Score:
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
                            <InfoCircleOutlined
                                style={{
                                    color: '#0066F5',
                                }}
                            />
                        </Tooltip>
                        <RenderStarRate value={overallScore} /> 
                    </HeaderText>
                    <MeshRecalculateBtn
                        isPrimary={false}
                        baseColor="#0066F5"
                        style={{ border: 'none', boxShadow: 'none', background: '#FAFAFA' }}
                        onClick={handleRecalculate}
                        hidden={!props?.isProductOwner || !isMeshCertificationInScope}
                        disabled={isScoreInProgress || disableRecalculate}
                    >
                        <SyncOutlined spin={isScoreInProgress} />
                        {isScoreInProgress ? 'Score in progress' : 'Recalculate'}
                    </MeshRecalculateBtn>
                </div>
                <div style={{ marginTop: '10px', gap: '4px' }}>
                    <HeaderText>
                        Updated: {formattedUpdatedTime}
                    </HeaderText>
                </div>
            </HeaderContainer>
            {overallScore !== null && overallScore !== 'N/A' && (
                <BodyContainer>
                    {certScoreData !== null && (
                        <Collapse className="custom-collapse" style={{ background: '#FFF' }}>
                            {items.map((item) => (
                                <Panel header={item.label} key={item.key}>
                                    {item.children}
                                </Panel>
                            ))}
                        </Collapse>
                    )}
                </BodyContainer>
            )}            
        </MeshCertScoreContainer>
    );
};