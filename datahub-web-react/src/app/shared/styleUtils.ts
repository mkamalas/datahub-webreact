import { CloseCircleFilled, SearchOutlined } from "@ant-design/icons";
import { Badge, Button, Checkbox, Input, Modal, Select, Typography } from "antd";
import styled, { css } from "styled-components/macro";
import { Link } from 'react-router-dom';

export function applyOpacity(hexColor: string, opacity: number) {
    if (hexColor.length !== 7) return hexColor;

    const updatedOpacity = Math.round(opacity * 2.55);

    return hexColor + updatedOpacity.toString(16).padStart(2, '0');
}

export const NewStyledButton = styled(Button)<{isPrimary: boolean; baseColor: string;}>`
    display: ${(props) => props?.hidden ? 'none' : 'flex'} !important;
    padding: 4px 15px !important;
    justify-content: center !important;
    align-items: center !important;
    gap: 4px !important;
    border-radius: 360px !important;
    color: ${(props) => props.isPrimary ? '#fff' : props.baseColor} !important;
    border: 1.5px solid ${(props) => props.baseColor} !important;
    background: ${(props) => props.isPrimary ? props.baseColor : '#fff'} !important;
    box-shadow: 0px 2px 0px 0px rgba(0, 0, 0, 0.02) !important;
    &:disabled {
        background: #939a9e !important;
        border: 1.5px solid #939a9e !important;
    }
`;

export const ConfirmationModal = styled(Modal)`
    ${css`
        .ant-modal-footer {
            padding-top: 20px !important;
            display: flex !important;
            justify-content: end;
            padding-bottom: 20px !important;
        }
        .ant-modal-header {
            border-top-left-radius: 8px !important;
            border-top-right-radius: 8px !important;
        }
        .ant-modal-content {
            border-bottom-left-radius: 8px !important;
            border-top-left-radius: 8px !important;
            border-top-right-radius: 8px !important;
            border-bottom-right-radius: 8px !important;
        }
    `}
`;

export const StyledSelectInput = styled(Select)`
&&& {
    border-radius: 4px;
    border: 1px solid #595959;
    font-size: 15px;
    color: '#8C8C8C';;
    width: 100%;
}
> .ant-input {
    font-size: 14px;
}
.ant-input-clear-icon {
    height: 15px;
    width: 15px;
}
`;

export const StyledSearchBar = styled(Input)`
&&& {
    border-radius: 4px;
    border: 1px solid #595959;
    height: 30px;
    font-size: 20px;
    color: '#8C8C8C';
    max-width: 280px;
}
> .ant-input {
    font-size: 14px;
}
.ant-input-clear-icon {
    height: 15px;
    width: 15px;
}
`;

export const ClearIcon = styled(CloseCircleFilled)`
svg {
    height: 15px;
    width: 15px;
    color: '#8C8C8C';
}
`;

export const SearchIcon = styled(SearchOutlined)`
svg {
    height: 15px;
    width: 15px;
}
`;

export const StyledLink = styled(Link)`
    color: #0066F5;
    font-family: Enterprise Sans VF;
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: 22px;
`;

export const MyDataContainer = styled.div`
    width: 1430px;
    padding: 24px;
    padding-top: 12px;
    border: 1px solid #E5E5E5;
    box-shadow: 2px 4px 8px 0px rgba(0, 0, 0, 0.15);
    margin: 0 0 8px 0;
    min-height: calc(100vh - 300px);
    background-color: #fff;
`;

export const MyDataHeader = styled(Typography)`
    color: #000;
    font-family: 'Graphik UHG';
    font-size: 24px;
    font-style: normal;
    font-weight: 700;
    line-height: 32px;
`;

export const MyDataDescription = styled(Typography)`
    color: var(--Neutral-8, #595959);
    font-family: 'Graphik UHG';
    font-size: 12px;
    font-style: normal;
    font-weight: 400;
    line-height: 20px;
    margin-bottom: 8px;
    border-bottom: 1px solid #e6e6e6;
`;

export const approvalIconStyling: React.CSSProperties = {
    position: 'relative',
    bottom: '3px',
    right: '3px',
};

export const ApproveModal = styled(Modal)`
    ${css`
        .ant-modal-footer {
            display: flex !important;
            justify-content: end;
        }
    `}
`;

export const NewStyledCheckbox = styled(Checkbox)`
    margin-top: 5px !important;
    margin-right: 12px;
    font-family: Enterprise Sans VF;
    font-size: 14px;
    font-weight: 400;
    line-height: 22px;
    text-align: left;
    color: rgba(0, 0, 0, 0.85);
    margin-right: 0px !important;

    .ant-checkbox {
        margin-right: 0px !important;
        width: Hug (16px)px;
        height: Hug (16px)px;
        gap: 0px;
        border-radius: 2px 0px 0px 0px;
        opacity: 0px;
        background-color: #FFFFFF;
    }
    .ant-checkbox + span {
        font-size: 14px;
    }
`;

export const ResourceDisclaimer = styled(Typography)`
    color: var(--Neutral-8, #595959);
    font-family: 'Graphik UHG';
    font-size: 12px;
    font-style: normal;
    font-weight: 400;
    line-height: 20px;
    margin-bottom: 8px;
    border-bottom: 1px solid #e6e6e6;
`;

export const StyledBadge = styled(Badge)`
    display: inline-block;
    background: #0066F5 !important;
    border-radius: 100px !important;
    border: none !important;
    margin-right: 5px;

    .ant-scroll-number,
    .ant-badge-count,
    .ant-badge-not-a-wrapper,
    .ant-badge {
        display: flex;
        background: #0066F5 !important;
        color: #FFF !important;
        text-align: center;
        font-family: 'Enterprise Sans VF', sans-serif;
        font-weight: 400;
        font-size: 10px;
        padding: 0 3px;
        border-radius: 100px !important;
        justify-content: center;
        align-items: center;
        border: none !important;
        box-shadow: none !important;
        min-width: 16px;
        height: 16px;
    }
`;
/**
 * TODO: merge this with {@link #applyOpacity} above
 */
export function applyOpacityToHexColor(hex, opacity) {
    // Ensure the hex color is valid and remove any leading #
    const finalHex = hex.replace(/^#/, '');

    // Convert opacity from 0-1 range to 0-255 range
    const alpha = Math.round(opacity * 255);

    // Convert the alpha value to a hex string and ensure it's 2 characters long
    const alphaHex = (alpha + 0x100).toString(16).substr(-2);

    // Return the original hex color with the alpha opacity appended
    return `#${finalHex}${alphaHex}`;
}
