import Icon, { CaretDownFilled } from '@ant-design/icons';
import { Select, Tooltip, Typography } from 'antd';
import React, { useState } from 'react';
import styled from 'styled-components';

import { ANTD_GRAY, ANTD_GRAY_V2 } from '@app/entity/shared/constants';
import { ProfileSidebarResizer } from '@app/entity/shared/containers/profile/sidebar/ProfileSidebarResizer';
import { SEARCH_RESULTS_BROWSE_SIDEBAR_ID } from '@app/onboarding/config/SearchOnboardingConfig';
import { BrowseProvider } from '@app/search/sidebar/BrowseContext';
import EntityNode from '@app/search/sidebar/EntityNode';
import SidebarLoadingError from '@app/search/sidebar/SidebarLoadingError';
import useSidebarEntities from '@app/search/sidebar/useSidebarEntities';

import openInNew from '@images/open_in_new.svg';

export const MAX_BROWSER_WIDTH = 500;
export const MIN_BROWSWER_WIDTH = 200;

export const SidebarWrapper = styled.div<{ visible: boolean; width: number }>`
    height: 100%;
    width: ${(props) => (props.visible ? `${props.width}px` : '0')};
    min-width: ${(props) => (props.visible ? `${props.width}px` : '0')};
    transition: width 250ms ease-in-out;
    background-color: ${ANTD_GRAY_V2[1]};
    background: white;
`;

const SidebarHeader = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-left: 24px;
    height: 47px;
    border-bottom: 1px solid ${(props) => props.theme.styles['border-color-base']};
    white-space: nowrap;
    font-family: "Enterprise Sans VF";
    font-size: 16px;
`;

const SidebarBody = styled.div<{ visible: boolean }>`
    height: calc(100% - 47px);
    padding-left: 16px;
    padding-right: 12px;
    padding-bottom: 200px;
    overflow: ${(props) => (props.visible ? 'auto' : 'hidden')};
    white-space: nowrap;
`;



const StyledIcon = styled(Icon)`
    color: ${ANTD_GRAY[8]};
    font-size: 16px;
    margin-right: -8px;
`;

type Props = {
    visible: boolean;
    isDatasetSelection?: boolean;
    isMLEnrichmentsFlow?: boolean;
    isAssetType?:boolean;
    isProductType?:boolean;
};

const BrowseSidebar = ({ visible, isDatasetSelection, isMLEnrichmentsFlow, isAssetType, isProductType }: Props) => {
    const { error, entityAggregations, retry } = useSidebarEntities({
        skip: !visible,
        isDatasetSelection: isDatasetSelection || false,
    });

    function fetchData(){
        if(isAssetType){
            return 'DATA_PRODUCT';
        }
        else if(isProductType){
            return 'DATA_ASSET';
        }
            return 'DATASET';

    }
    const [browserWidth, setBrowserWith] = useState(window.innerWidth * 0.2);
    const [sortBy, setSortBy] = useState('default');

    return (
        <>
            <SidebarWrapper
                visible={visible}
                width={browserWidth}
                id={SEARCH_RESULTS_BROWSE_SIDEBAR_ID}
                data-testid="browse-v2"
            >
                {!isProductType && !isAssetType && (
                <SidebarHeader>
                    <Typography.Text strong> Navigate</Typography.Text>
                    </SidebarHeader>
                )}
                <SidebarBody visible={visible}>
                    {entityAggregations && !entityAggregations.length && <div>No results found</div>}
                    {entityAggregations
                        ?.filter((entityAggregation) => isDatasetSelection ? entityAggregation.value === fetchData() : true)
                        ?.map((entityAggregation) => (
                            <BrowseProvider key={entityAggregation?.value} entityAggregation={entityAggregation} isMLEnrichmentsFlow={isMLEnrichmentsFlow || false}>
                                <EntityNode sortBy={sortBy} setSortBy = {setSortBy}/>
                            </BrowseProvider>
                        ))}
                    {error && <SidebarLoadingError onClickRetry={retry} />}
                    <Typography.Text strong style={{ marginTop: '30px', display: 'block', paddingLeft: '12px' }}> Unable to find data?
                        <div style={{ marginTop: '8px' }}><a href="https://forms.office.com/pages/responsepage.aspx?id=yvoF2yrInUu5xQ9ktnVUIUhUyi59vqhIob37bxHt3ZJUQUhEWUNURUlJOFBWRzdITTcwR09MNDFOTy4u" target="_blank" style={{ display: 'inline-flex', alignItems: 'center'}}>Use this Form <img src={openInNew} alt="open new" className="open-in-new-logo" style={{ marginLeft: '4px' }} /></a> </div>
                    </Typography.Text>
                </SidebarBody>
            </SidebarWrapper>
            <ProfileSidebarResizer
                setSidePanelWidth={(widthProp) =>
                    setBrowserWith(Math.min(Math.max(widthProp, MIN_BROWSWER_WIDTH), MAX_BROWSER_WIDTH))
                }
                initialSize={browserWidth}
                isSidebarOnLeft
            />
        </>
    );
};

export default BrowseSidebar;
